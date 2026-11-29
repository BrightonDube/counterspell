import { describe, expect, it, vi } from 'vitest';

import { BotEngine, MinimaxWorkerClient } from './bot-engine.js';
import { DIFFICULTY_LEVELS } from './engine-config.js';

const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('BotEngine', () => {
  it('uses Stockfish as the primary engine', async () => {
    const stockfish = {
      chooseMove: vi.fn().mockResolvedValue({ uci: 'e2e4' }),
      stop: vi.fn(),
      dispose: vi.fn()
    };
    const fallback = { chooseMove: vi.fn(), dispose: vi.fn() };
    const engine = new BotEngine({ stockfish, fallback });

    await expect(
      engine.chooseMove({
        fen: startFen,
        difficulty: DIFFICULTY_LEVELS[0],
        seed: 'seed',
        requestId: 9
      })
    ).resolves.toEqual({ engine: 'stockfish', uci: 'e2e4', ponder: undefined });
    expect(fallback.chooseMove).not.toHaveBeenCalled();
  });

  it('falls back to the minimax worker when Stockfish is unavailable', async () => {
    const stockfish = {
      chooseMove: vi.fn().mockRejectedValue(new Error('wasm unavailable')),
      stop: vi.fn(),
      dispose: vi.fn()
    };
    const fallback = {
      chooseMove: vi.fn().mockResolvedValue({ uci: 'a2a3', san: 'a3' }),
      dispose: vi.fn()
    };
    const engine = new BotEngine({ stockfish, fallback });

    const result = await engine.chooseMove({
      fen: startFen,
      difficulty: DIFFICULTY_LEVELS[0],
      seed: 'seed',
      requestId: 9
    });
    expect(result).toEqual({ engine: 'minimax', uci: 'a2a3', san: 'a3' });
    expect(fallback.chooseMove).toHaveBeenCalledWith({
      fen: startFen,
      seed: 'seed',
      requestId: 9
    });
    await expect(
      engine.chooseMove({
        fen: startFen,
        difficulty: DIFFICULTY_LEVELS[0],
        seed: 'seed',
        requestId: 10
      })
    ).resolves.toMatchObject({ engine: 'minimax' });
    expect(stockfish.chooseMove).toHaveBeenCalledTimes(1);
  });

  it('rejects an illegal Stockfish move before it can reach chess.js', async () => {
    const stockfish = {
      chooseMove: vi.fn().mockResolvedValue({ uci: 'a1a8' }),
      stop: vi.fn(),
      dispose: vi.fn()
    };
    const fallback = {
      chooseMove: vi.fn().mockResolvedValue({ uci: 'a2a3', san: 'a3' }),
      dispose: vi.fn()
    };
    const engine = new BotEngine({ stockfish, fallback });

    const result = await engine.chooseMove({
      fen: startFen,
      difficulty: DIFFICULTY_LEVELS[0],
      seed: 'seed',
      requestId: 9,
      isLegal: (uci) => uci === 'a2a3'
    });
    expect(result).toMatchObject({ engine: 'minimax', uci: 'a2a3' });
  });

  it('stops and disposes both engine paths', async () => {
    const stockfish = { chooseMove: vi.fn(), stop: vi.fn(), dispose: vi.fn() };
    const fallback = {
      chooseMove: vi.fn(),
      stop: vi.fn(),
      dispose: vi.fn()
    };
    const engine = new BotEngine({ stockfish, fallback });
    engine.stop();
    await engine.dispose();
    expect(stockfish.stop).toHaveBeenCalled();
    expect(stockfish.dispose).toHaveBeenCalled();
    expect(fallback.stop).toHaveBeenCalled();
    expect(fallback.dispose).toHaveBeenCalled();
  });
});

describe('MinimaxWorkerClient', () => {
  it('resolves only the response carrying the matching request id', async () => {
    /** @type {import('./bot-engine.js').WorkerLike & { messages: unknown[] }} */
    const worker = {
      messages: [],
      onmessage: null,
      onerror: null,
      postMessage(message) {
        this.messages.push(message);
        queueMicrotask(() =>
          this.onmessage?.({ data: { ok: true, requestId: 7, uci: 'e7e5' } })
        );
      },
      terminate: vi.fn()
    };
    const client = new MinimaxWorkerClient({ worker });
    await expect(
      client.chooseMove({ fen: startFen, seed: 's', requestId: 7 })
    ).resolves.toEqual({ uci: 'e7e5', san: undefined });
    expect(worker.messages[0]).toEqual({
      fen: startFen,
      seed: 's',
      requestId: 7
    });
  });

  it('stops an in-flight search and terminates the fallback worker', async () => {
    /** @type {import('./bot-engine.js').WorkerLike} */
    const worker = {
      onmessage: null,
      onerror: null,
      postMessage: vi.fn(),
      terminate: vi.fn()
    };
    const client = new MinimaxWorkerClient({ worker });
    const pending = client.chooseMove({
      fen: startFen,
      seed: 's',
      requestId: 7
    });
    client.stop();
    await expect(pending).rejects.toThrow('fallback stopped');
    expect(worker.terminate).toHaveBeenCalled();
  });

  it('times out cleanly and terminates the fallback worker', async () => {
    vi.useFakeTimers();
    /** @type {import('./bot-engine.js').WorkerLike} */
    const worker = {
      onmessage: null,
      onerror: null,
      postMessage: vi.fn(),
      terminate: vi.fn()
    };
    const client = new MinimaxWorkerClient({ worker, timeoutMs: 10 });
    const pending = client.chooseMove({
      fen: startFen,
      seed: 's',
      requestId: 7
    });
    const assertion = expect(pending).rejects.toThrow('fallback timed out');
    await vi.advanceTimersByTimeAsync(10);
    await assertion;
    expect(worker.terminate).toHaveBeenCalled();
    vi.useRealTimers();
  });
});
