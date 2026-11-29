import {
  getDifficulty,
  STOCKFISH_ASSET_MANIFEST,
  uciSetupCommands
} from './engine-config.js';

const DEFAULT_INIT_TIMEOUT_MS = 5000;
const DEFAULT_STALE_STOP_TIMEOUT_MS = 250;

/** @typedef {{ onmessage: any, onerror: any, postMessage(message: string): void, terminate?: () => void }} WorkerLike */
/** @typedef {{ promise: Promise<void>, resolve: () => void, reject: (reason?: unknown) => void, timer: ReturnType<typeof setTimeout> }} Waiter */
/** @typedef {{ uci: string | null, ponder?: string }} EngineMove */

/** @param {string} line @returns {EngineMove | null} */
function parseBestMove(line) {
  const match = /^bestmove\s+(\S+)(?:\s+ponder\s+(\S+))?/.exec(line);
  if (!match) return null;
  return { uci: match[1] === '(none)' ? null : match[1], ponder: match[2] };
}

export class StockfishClient {
  /** @param {{ worker?: WorkerLike, workerUrl?: string, createWorker?: (url: string) => WorkerLike, initTimeoutMs?: number, staleStopTimeoutMs?: number }} [options] */
  constructor({
    worker,
    workerUrl = STOCKFISH_ASSET_MANIFEST.workerUrl,
    createWorker = (/** @type {string} */ url) => new Worker(url),
    initTimeoutMs = DEFAULT_INIT_TIMEOUT_MS,
    staleStopTimeoutMs = DEFAULT_STALE_STOP_TIMEOUT_MS
  } = {}) {
    this.workerUrl = workerUrl;
    this.createWorker = createWorker;
    this.initTimeoutMs = initTimeoutMs;
    this.staleStopTimeoutMs = staleStopTimeoutMs;
    /** @type {WorkerLike | null} */
    this.worker = worker ?? null;
    this.workerReady = false;
    this.failed = false;
    this.disposed = false;
    /** @type {Promise<void> | null} */
    this.initPromise = null;
    /** @type {Waiter | null} */
    this.initWaiter = null;
    /** @type {Waiter | null} */
    this.staleWaiter = null;
    /** @type {{ resolve: (value: EngineMove | PromiseLike<EngineMove>) => void, reject: (reason?: unknown) => void, timer: ReturnType<typeof setTimeout> } | null} */
    this.active = null;
    this.tail = Promise.resolve();
    if (worker) this.#attach(worker);
  }

  init() {
    if (this.disposed) return Promise.reject(new Error('Stockfish disposed'));
    if (this.failed) return Promise.reject(new Error('Stockfish unavailable'));
    if (this.workerReady) return Promise.resolve();
    this.initPromise ??= new Promise((resolve, reject) => {
      const worker = this.#ensureWorker();
      const timer = setTimeout(() => {
        this.initWaiter = null;
        this.failed = true;
        reject(new Error('Stockfish initialization timed out'));
      }, this.initTimeoutMs);
      this.initWaiter = {
        promise: Promise.resolve(),
        resolve: () => resolve(undefined),
        reject,
        timer
      };
      try {
        worker.postMessage('uci');
      } catch (error) {
        this.#failInit(error);
      }
    }).finally(() => {
      if (!this.failed) this.initPromise = null;
    });
    return this.initPromise;
  }

  /** @param {{ fen: string, difficulty?: import('./engine-config.js').DifficultyLevel | string, timeoutMs?: number }} options @returns {Promise<EngineMove>} */
  chooseMove({ fen, difficulty, timeoutMs }) {
    if (this.disposed) return Promise.reject(new Error('Stockfish disposed'));
    this.#supersedeActive();
    const level = getDifficulty(
      typeof difficulty === 'string'
        ? difficulty
        : (difficulty?.id ?? 'intermediate')
    );
    const bound = timeoutMs ?? level.movetimeMs + 1000;
    const run = async () => {
      await this.init();
      await this.#waitForObsoleteBestMove();
      return this.#startSearch({ fen, level, timeoutMs: bound });
    };
    const result = this.tail.then(run, run);
    this.tail = result.then(
      () => {},
      () => {}
    );
    return result;
  }

  stop() {
    this.#supersedeActive();
  }

  async dispose() {
    this.disposed = true;
    this.#supersedeActive();
    this.#rejectWaiter(this.initWaiter, new Error('Stockfish disposed'));
    this.#rejectWaiter(this.staleWaiter, new Error('Stockfish disposed'));
    this.worker?.terminate?.();
    this.worker = null;
    this.workerReady = false;
  }

  #ensureWorker() {
    if (this.worker) return this.worker;
    try {
      this.worker = this.createWorker(this.workerUrl);
      this.#attach(this.worker);
      return this.worker;
    } catch (error) {
      this.failed = true;
      throw error;
    }
  }

  /** @param {WorkerLike} worker */
  #attach(worker) {
    worker.onmessage = (/** @type {{ data?: unknown }} */ event) =>
      this.#handleMessage(event);
    worker.onerror = (/** @type {unknown} */ event) => {
      const error =
        event instanceof Error ? event : new Error('Stockfish worker error');
      this.failed = true;
      this.#supersedeActive(error);
      this.#rejectWaiter(this.initWaiter, error);
      this.#rejectWaiter(this.staleWaiter, error);
    };
  }

  /** @param {{ data?: unknown }} event */
  #handleMessage(event) {
    const line = typeof event?.data === 'string' ? event.data : '';
    if (line === 'uciok' && this.initWaiter) {
      this.workerReady = true;
      this.#resolveWaiter(this.initWaiter);
      return;
    }
    const best = parseBestMove(line);
    if (!best) return;
    if (this.staleWaiter) {
      this.#resolveWaiter(this.staleWaiter);
      return;
    }
    const active = this.active;
    if (!active) return;
    this.active = null;
    clearTimeout(active.timer);
    active.resolve(best);
  }

  /** @param {{ fen: string, level: import('./engine-config.js').DifficultyLevel, timeoutMs: number }} options @returns {Promise<EngineMove>} */
  #startSearch({ fen, level, timeoutMs }) {
    if (this.disposed) return Promise.reject(new Error('Stockfish disposed'));
    if (this.failed) return Promise.reject(new Error('Stockfish unavailable'));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.active = null;
        this.failed = true;
        this.#send('stop');
        reject(new Error('Stockfish search timed out'));
      }, timeoutMs);
      this.active = { resolve, reject, timer };
      try {
        for (const command of uciSetupCommands(level)) this.#send(command);
        this.#send('ucinewgame');
        this.#send(`position fen ${fen}`);
        this.#send(`go movetime ${level.movetimeMs}`);
      } catch (error) {
        this.active = null;
        clearTimeout(timer);
        this.failed = true;
        reject(error);
      }
    });
  }

  /** @param {unknown} [reason] */
  #supersedeActive(reason = new Error('Stockfish request superseded')) {
    const active = this.active;
    if (!active) return;
    this.active = null;
    clearTimeout(active.timer);
    if (!this.disposed && !this.failed) {
      this.staleWaiter = this.#waiter(this.staleStopTimeoutMs);
      try {
        this.#send('stop');
      } catch (error) {
        this.failed = true;
        this.#rejectWaiter(this.staleWaiter, error);
      }
    }
    active.reject(reason);
  }

  #waitForObsoleteBestMove() {
    return this.staleWaiter?.promise ?? Promise.resolve();
  }

  /** @param {number} timeoutMs @returns {Waiter} */
  #waiter(timeoutMs) {
    /** @type {() => void} */
    let resolveWaiter = () => {};
    /** @type {(reason?: unknown) => void} */
    let rejectWaiter = () => {};
    /** @type {Waiter} */
    const wait = {
      promise: Promise.resolve(),
      resolve: resolveWaiter,
      reject: rejectWaiter,
      timer: setTimeout(() => {}, 0)
    };
    clearTimeout(wait.timer);
    wait.promise = new Promise((resolve, reject) => {
      wait.resolve = () => resolve();
      wait.reject = reject;
      wait.timer = setTimeout(() => {
        if (this.staleWaiter === wait) this.staleWaiter = null;
        this.failed = true;
        reject(new Error('Stockfish previous search did not stop'));
      }, timeoutMs);
    });
    void wait.promise.catch(() => {});
    return wait;
  }

  /** @param {Waiter} waiter */
  #resolveWaiter(waiter) {
    clearTimeout(waiter.timer);
    if (waiter === this.initWaiter) this.initWaiter = null;
    if (waiter === this.staleWaiter) this.staleWaiter = null;
    waiter.resolve();
  }

  /** @param {Waiter | null} waiter @param {unknown} error */
  #rejectWaiter(waiter, error) {
    if (!waiter) return;
    clearTimeout(waiter.timer);
    if (waiter === this.initWaiter) this.initWaiter = null;
    if (waiter === this.staleWaiter) this.staleWaiter = null;
    waiter.reject(error);
  }

  /** @param {unknown} error */
  #failInit(error) {
    this.failed = true;
    this.#rejectWaiter(this.initWaiter, error);
  }

  /** @param {string} command */
  #send(command) {
    this.#ensureWorker().postMessage(command);
  }
}
