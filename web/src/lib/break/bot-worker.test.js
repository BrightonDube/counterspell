import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('minimax fallback worker', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('echoes request identity so stale replies can be discarded', async () => {
    /** @type {unknown[]} */
    const posted = [];
    vi.stubGlobal('self', {
      location: { origin: 'https://counterspel.online' },
      postMessage: (/** @type {unknown} */ message) => posted.push(message)
    });
    await import('./bot.worker.js');

    const workerGlobal =
      /** @type {{ onmessage?: (event: { origin: string, data: unknown }) => void }} */ (
        /** @type {unknown} */ (self)
      );
    workerGlobal.onmessage?.({
      origin: '',
      data: {
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        seed: 'request-echo-test',
        requestId: 42
      }
    });

    expect(posted).toEqual([
      expect.objectContaining({ ok: true, requestId: 42 })
    ]);
  });
});
