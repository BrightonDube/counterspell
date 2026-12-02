import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import {
  defined,
  forAll,
  legalMove,
  legalMoveArbitrary,
  boardWidth,
  orientation
} from './test-arbitraries.js';

describe('legalMove', () => {
  it('returns a move that the position accepts and that is in its legal list', () => {
    forAll(legalMoveArbitrary, ({ before, move }) => {
      const game = new Chess(before);
      const legal = game
        .moves({ verbose: true })
        .map((m) => `${m.from}${m.to}${m.promotion ?? ''}`);
      expect(legal).toContain(`${move.from}${move.to}${move.promotion ?? ''}`);
      expect(new Chess(before).move(move)).toBeTruthy();
    });
  });

  it('returns a move with from, to, piece, color and flags', () => {
    const { move } = legalMove({ start: 0, plies: 0, seed: 7 });
    expect(move.from).toMatch(/^[a-h][1-8]$/);
    expect(move.to).toMatch(/^[a-h][1-8]$/);
    expect(['p', 'n', 'b', 'r', 'q', 'k']).toContain(move.piece);
    expect(['w', 'b']).toContain(move.color);
    expect(typeof move.flags).toBe('string');
  });

  it('reaches a capture on a position chosen by the test', () => {
    // Fixed literal: white knight on f3 takes the black pawn on e5 after the opening moves.
    const game = new Chess(
      'rnbqkbnr/pppp1ppp/8/4p3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2'
    );
    const capture = defined(
      game.moves({ verbose: true }).find((m) => m.flags.includes('c'))
    );
    expect(capture).toBeDefined();
    expect(capture.to).toBe('e5');
    expect(capture.captured).toBe('p');
  });
});

describe('board helpers', () => {
  it('boardWidth stays between 200 and 1200', () => {
    for (let seed = 1; seed < 50; seed++) {
      const w = boardWidth(seed);
      expect(w).toBeGreaterThanOrEqual(200);
      expect(w).toBeLessThanOrEqual(1200);
    }
  });

  it('orientation is white or black', () => {
    for (let seed = 1; seed < 20; seed++) {
      expect(['white', 'black']).toContain(orientation(seed));
    }
  });
});
