import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';

import { terminalResult } from './game-result.js';

describe('terminalResult', () => {
  it('reports a player win after checkmate', () => {
    const game = new Chess(
      'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3'
    );
    expect(terminalResult(game, 'b')).toEqual({
      outcome: 'win',
      reason: 'Checkmate.'
    });
  });

  it('reports a player loss after checkmate', () => {
    const game = new Chess(
      'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3'
    );
    expect(terminalResult(game, 'w')).toEqual({
      outcome: 'loss',
      reason: 'Checkmate.'
    });
  });

  it('explains stalemate', () => {
    const game = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    expect(terminalResult(game, 'w')).toEqual({
      outcome: 'draw',
      reason: 'Stalemate.'
    });
  });

  it('explains insufficient material', () => {
    const game = new Chess('8/8/8/8/8/8/8/K6k w - - 0 1');
    expect(terminalResult(game, 'w')).toEqual({
      outcome: 'draw',
      reason: 'Insufficient material.'
    });
  });

  it('returns null while play can continue', () => {
    expect(terminalResult(new Chess(), 'w')).toBeNull();
  });
});
