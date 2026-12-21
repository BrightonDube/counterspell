// Web Worker wrapper around the minimax search. Receives { fen, seed, requestId }
// and posts back chooseMove's result with the request identity. Never touches the DOM.
import { chooseMove, seededRng } from './minimax.js';

self.onmessage = (event) => {
  if (event.origin !== '' && event.origin !== self.location.origin) return;
  const { fen, seed, requestId } = event.data || {};
  try {
    const result = chooseMove(fen, { rng: seededRng(seed ?? '') });
    self.postMessage({ ok: true, requestId, ...result });
  } catch (err) {
    self.postMessage({ ok: false, requestId, error: String(err) });
  }
};
