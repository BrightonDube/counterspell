/** @typedef {{ chooseMove(options: Record<string, unknown>): Promise<any>, stop?: () => void, dispose?: () => void | Promise<void> }} EngineClient */
/** @typedef {{ onmessage: any, onerror: any, postMessage(message: unknown): void, terminate?: () => void }} WorkerLike */

export class BotEngine {
  /** @param {{ stockfish?: EngineClient, fallback?: EngineClient }} [options] */
  constructor({ stockfish, fallback } = {}) {
    this.stockfish = stockfish;
    this.fallback = fallback;
    this.stockfishFailed = false;
    this.disposed = false;
  }

  /**
   * @param {{ fen: string, difficulty?: import('./engine-config.js').DifficultyLevel, seed?: string, requestId?: number, isLegal?: (uci: string) => boolean }} options
   */
  async chooseMove({ fen, difficulty, seed, requestId, isLegal }) {
    if (this.disposed) throw new Error('bot engine disposed');
    if (!this.stockfishFailed && this.stockfish) {
      try {
        const result = await this.stockfish.chooseMove({ fen, difficulty });
        if (result?.uci && (!isLegal || isLegal(result.uci))) {
          return {
            engine: 'stockfish',
            uci: result.uci,
            ponder: result.ponder
          };
        }
        throw new Error('Stockfish returned no legal move');
      } catch {
        this.stockfishFailed = true;
      }
    }
    if (!this.fallback) throw new Error('no fallback engine configured');
    const result = await this.fallback.chooseMove({ fen, seed, requestId });
    return { engine: 'minimax', ...result };
  }

  stop() {
    this.stockfish?.stop?.();
    this.fallback?.stop?.();
  }

  async dispose() {
    this.disposed = true;
    this.stop();
    await Promise.allSettled([
      this.stockfish?.dispose?.(),
      this.fallback?.dispose?.()
    ]);
  }
}

export class MinimaxWorkerClient {
  /** @param {{ worker?: WorkerLike, createWorker?: () => WorkerLike, timeoutMs?: number }} [options] */
  constructor({ worker, createWorker, timeoutMs = 1500 } = {}) {
    /** @type {WorkerLike | null} */
    this.worker = worker ?? null;
    this.createWorker = createWorker;
    this.timeoutMs = timeoutMs;
    /** @type {{ requestId?: number, resolve: (value: unknown) => void, reject: (reason?: unknown) => void, timer: ReturnType<typeof setTimeout> } | null} */
    this.active = null;
    this.disposed = false;
    if (worker) this.#attach(worker);
  }

  /** @param {{ fen: string, seed?: string, requestId?: number }} options */
  chooseMove({ fen, seed, requestId }) {
    if (this.disposed) return Promise.reject(new Error('fallback disposed'));
    this.#rejectActive(new Error('fallback request superseded'));
    return new Promise((resolve, reject) => {
      let worker;
      try {
        worker = this.#ensureWorker();
      } catch (error) {
        reject(error);
        return;
      }
      const timer = setTimeout(() => {
        const active = this.active;
        this.active = null;
        worker.terminate?.();
        if (this.worker === worker) this.worker = null;
        active?.reject(new Error('fallback timed out'));
      }, this.timeoutMs);
      this.active = { requestId, resolve, reject, timer };
      try {
        worker.postMessage({ fen, seed, requestId });
      } catch (error) {
        this.active = null;
        clearTimeout(timer);
        reject(error);
      }
    });
  }

  stop() {
    this.#rejectActive(new Error('fallback stopped'));
    this.worker?.terminate?.();
    this.worker = null;
  }

  dispose() {
    this.disposed = true;
    this.#rejectActive(new Error('fallback disposed'));
    this.worker?.terminate?.();
    this.worker = null;
  }

  #ensureWorker() {
    if (this.worker) return this.worker;
    if (!this.createWorker) throw new Error('fallback worker unavailable');
    this.worker = this.createWorker();
    this.#attach(this.worker);
    return this.worker;
  }

  /** @param {WorkerLike} worker */
  #attach(worker) {
    worker.onmessage = (/** @type {{ data?: any }} */ event) => {
      const data = event?.data || {};
      const active = this.active;
      if (!active || data.requestId !== active.requestId) return;
      this.active = null;
      clearTimeout(active.timer);
      if (data.ok && data.uci) {
        active.resolve({ uci: data.uci, san: data.san });
      } else {
        active.reject(new Error(data.error || 'fallback failed'));
      }
    };
    worker.onerror = () => {
      this.#rejectActive(new Error('fallback worker error'));
    };
  }

  /** @param {unknown} error */
  #rejectActive(error) {
    const active = this.active;
    if (!active) return;
    this.active = null;
    clearTimeout(active.timer);
    active.reject(error);
  }
}
