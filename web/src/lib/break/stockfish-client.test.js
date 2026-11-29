import { afterEach, describe, expect, it, vi } from 'vitest';

import { DIFFICULTY_LEVELS } from './engine-config.js';
import { StockfishClient } from './stockfish-client.js';

class RespondingWorker {
  constructor() {
    /** @type {string[]} */
    this.messages = [];
    this.terminated = false;
    /** @type {((event: { data: string }) => void) | null} */
    this.onmessage = null;
    this.onerror = null;
  }

  /** @param {string} message */
  postMessage(message) {
    this.messages.push(message);
    queueMicrotask(() => {
      if (this.terminated) return;
      if (message === 'uci') this.emit('uciok');
      if (message === 'isready') this.emit('readyok');
      if (String(message).startsWith('go ')) {
        this.emit('info depth 8 seldepth 12 score cp 24 nodes 1234');
        this.emit('bestmove e2e4 ponder e7e5');
      }
      if (message === 'stop') this.emit('bestmove e7e5');
    });
  }

  /** @param {string} data */
  emit(data) {
    this.onmessage?.({ data });
  }

  terminate() {
    this.terminated = true;
  }
}

class SilentWorker {
  constructor() {
    /** @type {string[]} */
    this.messages = [];
    this.terminated = false;
    /** @type {((event: { data: string }) => void) | null} */
    this.onmessage = null;
    this.onerror = null;
  }

  /** @param {string} message */
  postMessage(message) {
    this.messages.push(message);
  }

  terminate() {
    this.terminated = true;
  }
}

afterEach(() => {
  vi.useRealTimers();
});

describe('StockfishClient', () => {
  it('initializes the pinned worker through UCI without loading an engine eagerly', async () => {
    const worker = new RespondingWorker();
    const client = new StockfishClient({ worker });

    expect(worker.messages).toEqual([]);
    await client.init();
    expect(worker.messages).toEqual(['uci']);
    await client.dispose();
    expect(worker.terminated).toBe(true);
  });

  it('configures the selected level and parses the best move', async () => {
    const worker = new RespondingWorker();
    const client = new StockfishClient({ worker });
    await client.init();

    const result = await client.chooseMove({
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      difficulty: DIFFICULTY_LEVELS[0]
    });

    expect(result).toEqual({ uci: 'e2e4', ponder: 'e7e5' });
    expect(worker.messages).toContain('setoption name Hash value 16');
    expect(worker.messages).toContain(
      'setoption name UCI_LimitStrength value true'
    );
    expect(worker.messages).toContain('setoption name UCI_Elo value 1320');
    expect(worker.messages).toContain('ucinewgame');
    expect(worker.messages).toContain(
      'position fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    );
    expect(worker.messages).toContain('go movetime 50');
  });

  it('rejects a timed-out search, asks Stockfish to stop and fails the client safely', async () => {
    vi.useFakeTimers();
    const worker = new SilentWorker();
    const client = new StockfishClient({ worker });
    client.workerReady = true;

    const search = client.chooseMove({
      fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
      difficulty: DIFFICULTY_LEVELS[0],
      timeoutMs: 20
    });
    const assertion = expect(search).rejects.toThrow(
      'Stockfish search timed out'
    );
    await vi.advanceTimersByTimeAsync(20);
    await assertion;
    expect(worker.messages).toContain('stop');
  });

  it('does not leak an unhandled rejection when stop has no engine reply', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      const worker = new SilentWorker();
      const client = new StockfishClient({ worker });
      client.workerReady = true;
      const search = client.chooseMove({
        fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
        difficulty: DIFFICULTY_LEVELS[0]
      });
      await vi.waitFor(() =>
        expect(worker.messages).toContain('go movetime 50')
      );
      client.stop();
      await expect(search).rejects.toThrow('superseded');
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });

  it('ignores an obsolete bestmove after a newer search supersedes it', async () => {
    const worker = new SilentWorker();
    const client = new StockfishClient({ worker });
    client.workerReady = true;

    const first = client.chooseMove({
      fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
      difficulty: DIFFICULTY_LEVELS[0]
    });
    await vi.waitFor(() => expect(worker.messages).toContain('go movetime 50'));
    const second = client.chooseMove({
      fen: '8/8/8/8/8/8/8/K6k b - - 0 1',
      difficulty: DIFFICULTY_LEVELS[1]
    });
    expect(worker.messages).toContain('stop');
    worker.onmessage?.({ data: 'bestmove a1a2' });
    await expect(first).rejects.toThrow('superseded');
    worker.onmessage?.({ data: 'bestmove h8h7' });
    await expect(second).resolves.toEqual({ uci: 'h8h7', ponder: undefined });
  });

  it('treats bestmove (none) as no move instead of corrupting chess.js', async () => {
    const worker = new RespondingWorker();
    worker.postMessage = function postMessage(message) {
      this.messages.push(message);
      queueMicrotask(() => {
        if (message === 'uci') this.emit('uciok');
        if (String(message).startsWith('go ')) this.emit('bestmove (none)');
      });
    };
    const client = new StockfishClient({ worker });
    await client.init();
    await expect(
      client.chooseMove({
        fen: '7k/5Q2/7K/8/8/8/8/8 b - - 0 1',
        difficulty: DIFFICULTY_LEVELS[0]
      })
    ).resolves.toEqual({ uci: null, ponder: undefined });
  });
});
