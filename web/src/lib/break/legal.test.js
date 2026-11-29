import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';

import { isLegalUci } from './legal.js';

describe('isLegalUci', () => {
  it('requires the correct promotion suffix', () => {
    const game = new Chess('8/P7/8/8/8/8/8/K6k w - - 0 1');
    expect(isLegalUci(game, 'a7a8q')).toBe(true);
    expect(isLegalUci(game, 'a7a8n')).toBe(true);
    expect(isLegalUci(game, 'a7a8')).toBe(false);
    expect(isLegalUci(game, 'a7a8k')).toBe(false);
  });

  it('accepts castling only from the matching legal move list', () => {
    const game = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    expect(isLegalUci(game, 'e1g1')).toBe(true);
    expect(isLegalUci(game, 'e1c1')).toBe(true);
    expect(isLegalUci(game, 'e8g8')).toBe(false);
  });

  it('accepts en passant only while chess.js exposes the capture', () => {
    const game = new Chess();
    for (const move of ['e4', 'a6', 'e5', 'f5']) game.move(move);
    expect(isLegalUci(game, 'e5f6')).toBe(true);
    game.move('exf6');
    expect(isLegalUci(game, 'e5f6')).toBe(false);
  });
});
