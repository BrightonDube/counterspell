import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { defined, forAll, legalMoveArbitrary } from './test-arbitraries.js';
import {
  pieceSymbol,
  capturedSquare,
  castleRook,
  moveKind
} from './carry-plan.js';

/** @typedef {import('./types.js').Move} Move */

/**
 * Type guard for a chess.js square name such as 'e5'.
 * @param {string} value
 * @returns {value is import('chess.js').Square}
 */
function isSquare(value) {
  return /^[a-h][1-8]$/.test(value);
}

describe('move helpers', () => {
  it('pieceSymbol joins colour and type', () => {
    expect(pieceSymbol('b', 'q')).toBe('bq');
  });

  it('capturedSquare returns the target on a normal capture, the pawn square on en passant, null otherwise', () => {
    expect(capturedSquare({ from: 'e4', to: 'd5', flags: 'c' })).toBe('d5');
    expect(capturedSquare({ from: 'd5', to: 'e6', flags: 'e' })).toBe('e5');
    expect(capturedSquare({ from: 'e2', to: 'e4', flags: 'b' })).toBeNull();
  });

  it('castleRook gives the four rook moves and null otherwise', () => {
    expect(castleRook({ color: 'w', flags: 'k' })).toEqual({
      from: 'h1',
      to: 'f1'
    });
    expect(castleRook({ color: 'w', flags: 'q' })).toEqual({
      from: 'a1',
      to: 'd1'
    });
    expect(castleRook({ color: 'b', flags: 'k' })).toEqual({
      from: 'h8',
      to: 'f8'
    });
    expect(castleRook({ color: 'b', flags: 'q' })).toEqual({
      from: 'a8',
      to: 'd8'
    });
    expect(castleRook({ color: 'w', flags: 'n' })).toBeNull();
  });

  it('moveKind classifies each flag set', () => {
    expect(moveKind({ flags: 'n' })).toBe('quiet');
    expect(moveKind({ flags: 'c' })).toBe('capture');
    expect(moveKind({ flags: 'e' })).toBe('en_passant');
    expect(moveKind({ flags: 'k' })).toBe('castle');
    expect(moveKind({ flags: 'p' })).toBe('promotion');
    expect(moveKind({ flags: 'pc' })).toBe('promotion_capture');
  });
});

describe('Property 6: captured square holds the captured piece', () => {
  // Feature: chess-bot-v3, Property 6: captured square
  it('the square before the move holds an opposite-colour piece of the captured type', () => {
    forAll(legalMoveArbitrary, ({ before, move }) => {
      if (!move.flags.includes('c') && !move.flags.includes('e')) return;
      const sq = defined(capturedSquare(move));
      if (!isSquare(sq)) throw new Error(`not a square: ${sq}`);
      const piece = new Chess(before).get(sq);
      expect(piece).toBeTruthy();
      expect(defined(piece).color).not.toBe(move.color);
      expect(defined(piece).type).toBe(move.captured);
    });
  });
});

/** @type {Move} */
const E7E5_QUIET = {
  from: 'e7',
  to: 'e5',
  piece: 'p',
  color: 'b',
  flags: 'n',
  san: 'e5',
  lan: 'e7e5'
};

describe('planCarry, quiet move', () => {
  it('hides e7 at 780 and reveals e5 at 1842, with nothing else', async () => {
    const { planCarry } = await import('./carry-plan.js');
    const plan = planCarry(E7E5_QUIET, { orientation: 'white' });
    expect(plan.hooks).toEqual([
      { at: 780, type: 'hide', square: 'e7' },
      { at: 1842, type: 'reveal', square: 'e5', symbol: 'bp' }
    ]);
    expect(plan.total).toBe(2300);
  });

  it('uses the literal phase boundaries', async () => {
    const { TIMINGS } = await import('./carry-plan.js');
    expect(TIMINGS).toEqual({
      eyes: [0, 420],
      reach: [420, 780],
      grasp_lift: [780, 1090],
      carry: [1090, 1610],
      place: [1610, 1900],
      return: [1900, 2300]
    });
  });

  it('Property 5: one reveal, last, at 80% of the place phase', async () => {
    // Feature: chess-bot-v3, Property 5: reveal timing
    const { planCarry } = await import('./carry-plan.js');
    const plan = planCarry(E7E5_QUIET, { orientation: 'white' });
    const reveals = plan.hooks.filter((h) => h.type === 'reveal');
    expect(reveals).toHaveLength(1);
    expect(plan.hooks[plan.hooks.length - 1]).toBe(reveals[0]);
    expect(reveals[0].at).toBeCloseTo(1610 + 0.8 * (1900 - 1610), 9);
  });

  it('Property 7: quiet plans run 2000 to 2500 ms', async () => {
    // Feature: chess-bot-v3, Property 7: quiet plan duration
    const { planCarry } = await import('./carry-plan.js');
    forAll(legalMoveArbitrary, ({ move }) => {
      if (move.flags !== 'n' && move.flags !== 'b') return;
      const plan = planCarry(move, { orientation: 'white' });
      expect(plan.total).toBeGreaterThanOrEqual(2000);
      expect(plan.total).toBeLessThanOrEqual(2500);
    });
  });

  it('rejects a missing field with TypeError and an unknown flag with TypeError', async () => {
    const { planCarry } = await import('./carry-plan.js');
    const { san: _san, ...noSan } = E7E5_QUIET;
    // Deliberately invalid input: a move with a missing field, passed as a test mock.
    expect(() => planCarry(/** @type {any} */ (noSan))).toThrow(TypeError);
    expect(() => planCarry({ ...E7E5_QUIET, flags: 'x' })).toThrow(TypeError);
  });

  it('gives the same plan from a full move and from a copy holding only the seven required fields', async () => {
    const { planCarry } = await import('./carry-plan.js');
    const full = { ...E7E5_QUIET, captured: undefined, lan: 'e7e5' };
    /** @type {Move} */
    const copy = {
      from: E7E5_QUIET.from,
      to: E7E5_QUIET.to,
      piece: E7E5_QUIET.piece,
      color: E7E5_QUIET.color,
      flags: E7E5_QUIET.flags,
      san: E7E5_QUIET.san,
      lan: E7E5_QUIET.lan
    };
    expect(planCarry(copy)).toEqual(planCarry(full));
  });
});

/** @type {Move} */
const EXD5 = {
  from: 'e4',
  to: 'd5',
  piece: 'p',
  color: 'w',
  flags: 'c',
  captured: 'p',
  san: 'exd5',
  lan: 'e4d5'
};
/** @type {Move} */
const DXE6 = {
  from: 'd5',
  to: 'e6',
  piece: 'p',
  color: 'w',
  flags: 'e',
  captured: 'p',
  san: 'dxe6',
  lan: 'd5e6'
};

describe('planCarry, captures and en passant', () => {
  it('plucks the captured piece with the off-hand, then carries it off to the left edge', async () => {
    const { planCarry } = await import('./carry-plan.js');
    const plan = planCarry(EXD5, { orientation: 'white' });
    const off = plan.segments.left;
    expect(off.find((s) => s.phase === 'reach')).toMatchObject({
      start: 420,
      end: 780
    });
    expect(off.find((s) => s.phase === 'pluck')).toMatchObject({
      start: 780,
      end: 1090
    });
    expect(off.find((s) => s.phase === 'carry_off')).toMatchObject({
      start: 1090,
      end: 1390
    });
    expect(off.find((s) => s.phase === 'return')).toMatchObject({
      start: 1390,
      end: 1790
    });
    expect(plan.offHandFade).toEqual({ at: 1790, duration: 300 });
    expect(plan.total).toBe(2300);
    expect(plan.hooks).toContainEqual({ at: 780, type: 'clear', square: 'd5' });
  });

  it('plucks the pawn on e5 for en passant, not the landing square e6', async () => {
    const { planCarry } = await import('./carry-plan.js');
    const plan = planCarry(DXE6, { orientation: 'white' });
    expect(plan.hooks).toContainEqual({ at: 780, type: 'clear', square: 'e5' });
    expect(
      plan.hooks.some((h) => h.type === 'clear' && h.square === 'e6')
    ).toBe(false);
  });

  it('small board: total 3270, moving hand starts at 1390, reveal at 2812', async () => {
    const { planCarry } = await import('./carry-plan.js');
    const plan = planCarry(EXD5, { orientation: 'white', small: true });
    expect(plan.total).toBe(3270);
    const moving = plan.segments.right;
    expect(defined(moving.find((s) => s.phase === 'reach')).start).toBe(1390);
    expect(defined(plan.hooks.find((h) => h.type === 'reveal')).at).toBeCloseTo(
      2812,
      9
    );
  });

  it('Property 5 and 6 for captures: clear before the single final reveal, on the captured square', async () => {
    // Feature: chess-bot-v3, Property 5 and 6: captures
    const { planCarry, capturedSquare } = await import('./carry-plan.js');
    forAll(legalMoveArbitrary, ({ move }) => {
      if (move.flags.includes('p')) return; // promotion captures are planned in T10
      if (!move.flags.includes('c') && !move.flags.includes('e')) return;
      const plan = planCarry(move, { orientation: 'white' });
      const reveal = defined(plan.hooks.find((h) => h.type === 'reveal'));
      const clear = defined(plan.hooks.find((h) => h.type === 'clear'));
      expect(clear.square).toBe(capturedSquare(move));
      expect(clear.at).toBeLessThan(reveal.at);
      expect(plan.hooks[plan.hooks.length - 1]).toBe(reveal);
    });
  });
});

describe('planCarry, castling', () => {
  it('e1g1 (white): king placed at 1842, rook hidden at 2500, rook revealed at 3350, total 3800', async () => {
    const { planCarry } = await import('./carry-plan.js');
    /** @type {Move} */
    const castle = {
      from: 'e1',
      to: 'g1',
      piece: 'k',
      color: 'w',
      flags: 'k',
      san: 'O-O',
      lan: 'e1g1'
    };
    const plan = planCarry(castle, { orientation: 'white' });
    expect(defined(plan.hooks.find((h) => h.type === 'set')).at).toBe(1842);
    expect(plan.hooks).toContainEqual({ at: 2500, type: 'hide', square: 'h1' });
    expect(plan.hooks.find((h) => h.type === 'reveal')).toMatchObject({
      at: 3350,
      square: 'f1'
    });
    expect(plan.total).toBe(3800);
  });

  it('Property 8: castling rook squares, order, lower rook arc and 1.6 to 2.0 times the quiet total', async () => {
    // Feature: chess-bot-v3, Property 8: castling plan
    const { planCarry, castleRook } = await import('./carry-plan.js');
    const quiet = planCarry(E7E5_QUIET, { orientation: 'white' }).total;
    forAll(legalMoveArbitrary, ({ move }) => {
      if (!move.flags.includes('k') && !move.flags.includes('q')) return;
      const plan = planCarry(move, { orientation: 'white' });
      const rook = defined(castleRook(move));
      const kingPlace = defined(plan.hooks.find((h) => h.type === 'set'));
      const rookHide = defined(
        plan.hooks.find((h) => h.type === 'hide' && h.square === rook.from)
      );
      expect(kingPlace.at).toBeLessThan(rookHide.at);
      const kingTrack = plan.tracks[0];
      const rookTrack = plan.tracks[1];
      expect(rookTrack.lift).toBeLessThan(kingTrack.lift);
      expect(plan.total / quiet).toBeGreaterThanOrEqual(1.6);
      expect(plan.total / quiet).toBeLessThanOrEqual(2.0);
    });
  });
});

describe('Property 9: promotion swap', () => {
  it('e7e8q (white): swap to wq at 1610 lasting 180 ms, before the 1842 reveal', async () => {
    const { planCarry } = await import('./carry-plan.js');
    /** @type {Move} */
    const promo = {
      from: 'e7',
      to: 'e8',
      piece: 'p',
      color: 'w',
      flags: 'p',
      promotion: 'q',
      san: 'e8=Q',
      lan: 'e7e8q'
    };
    const plan = planCarry(promo, { orientation: 'white' });
    const track = plan.tracks[0];
    expect(track.symbol).toBe('wp');
    expect(track.swap).toEqual({ at: 1610, duration: 180, symbol: 'wq' });
    const swap = defined(track.swap);
    expect(swap.at + swap.duration).toBeLessThan(
      defined(plan.hooks.find((h) => h.type === 'reveal')).at
    );
  });

  it('Property 9: every promotion, with or without capture, swaps to the chosen piece before the reveal', async () => {
    // Feature: chess-bot-v3, Property 9: promotion
    const { planCarry, pieceSymbol } = await import('./carry-plan.js');
    forAll(legalMoveArbitrary, ({ move }) => {
      if (!move.flags.includes('p')) return;
      const plan = planCarry(move, { orientation: 'white' });
      const track = plan.tracks[0];
      const swap = defined(track.swap);
      expect(swap.at).toBe(1610);
      expect(swap.duration).toBe(180);
      expect(swap.symbol).toBe(
        pieceSymbol(move.color, defined(move.promotion))
      );
      expect(swap.at + swap.duration).toBeLessThan(
        defined(plan.hooks.find((h) => h.type === 'reveal')).at
      );
    });
  });
});
