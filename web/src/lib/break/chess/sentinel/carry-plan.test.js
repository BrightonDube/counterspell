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
