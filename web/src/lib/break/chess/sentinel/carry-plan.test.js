import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { forAll, legalMoveArbitrary } from './test-arbitraries.js';
import { pieceSymbol, capturedSquare, castleRook, moveKind } from './carry-plan.js';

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
		expect(castleRook({ color: 'w', flags: 'k' })).toEqual({ from: 'h1', to: 'f1' });
		expect(castleRook({ color: 'w', flags: 'q' })).toEqual({ from: 'a1', to: 'd1' });
		expect(castleRook({ color: 'b', flags: 'k' })).toEqual({ from: 'h8', to: 'f8' });
		expect(castleRook({ color: 'b', flags: 'q' })).toEqual({ from: 'a8', to: 'd8' });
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
			const sq = capturedSquare(move);
			const piece = new Chess(before).get(sq);
			expect(piece).toBeTruthy();
			expect(piece.color).not.toBe(move.color);
			expect(piece.type).toBe(move.captured);
		});
	});
});

const E7E5 = { from: 'e7', to: 'e5', piece: 'p', color: 'b', flags: 'b', san: 'e5', lan: 'e7e5' };
const E7E5_QUIET = { from: 'e7', to: 'e5', piece: 'p', color: 'b', flags: 'n', san: 'e5', lan: 'e7e5' };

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
		const { san, ...noSan } = E7E5_QUIET;
		expect(() => planCarry(noSan)).toThrow(TypeError);
		expect(() => planCarry({ ...E7E5_QUIET, flags: 'x' })).toThrow(TypeError);
	});

	it('gives the same plan from a full move and from a copy holding only the seven required fields', async () => {
		const { planCarry } = await import('./carry-plan.js');
		const full = { ...E7E5_QUIET, captured: undefined, lan: 'e7e5' };
		const copy = {
			from: E7E5_QUIET.from, to: E7E5_QUIET.to, piece: E7E5_QUIET.piece, color: E7E5_QUIET.color,
			flags: E7E5_QUIET.flags, san: E7E5_QUIET.san, lan: E7E5_QUIET.lan
		};
		expect(planCarry(copy)).toEqual(planCarry(full));
	});
});
