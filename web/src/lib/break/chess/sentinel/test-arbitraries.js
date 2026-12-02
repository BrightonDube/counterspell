// Test helpers for the Skull Sentinel carry planner.
// legalMove() builds a real chess.js position and picks one legal move from it,
// so property tests run on positions the rules engine actually allows.
import { Chess } from 'chess.js';
import fc from 'fast-check';

export const START_FENS = [
	'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
	// Castling both sides for both colours.
	'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
	// En passant available for white on f6.
	'rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3',
	// Promotion with capture on b8 and a plain promotion on a8.
	'1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1'
];

/** Small seeded random generator (mulberry32). Returns a function giving values in [0, 1). */
export function seededRandom(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Build one legal position and pick one legal move from it.
 * @param {{start?: number, plies?: number, seed?: number}} spec
 * @returns {{before: string, move: object}}
 */
export function legalMove({ start = 0, plies = 0, seed = 1 } = {}) {
	const rnd = seededRandom(seed);
	const game = new Chess(START_FENS[start % START_FENS.length]);
	for (let i = 0; i < plies && !game.isGameOver(); i++) {
		const options = game.moves({ verbose: true });
		if (options.length === 0) break;
		game.move(options[Math.floor(rnd() * options.length)]);
	}
	const options = game.moves({ verbose: true });
	const move = options[Math.floor(rnd() * options.length)];
	return { before: game.fen(), move: { ...move } };
}

/** fast-check arbitrary that yields {before, move} from legalMove(). */
export const legalMoveArbitrary = fc
	.record({
		start: fc.integer({ min: 0, max: START_FENS.length - 1 }),
		plies: fc.integer({ min: 0, max: 60 }),
		seed: fc.integer({ min: 1, max: 0x7fffffff })
	})
	.map((spec) => legalMove(spec));

/**
 * Run a predicate over 100 generated cases.
 * @param {fc.Arbitrary} arbitrary
 * @param {(value: any) => boolean | void} predicate
 */
export function forAll(arbitrary, predicate) {
	fc.assert(fc.property(arbitrary, predicate), { numRuns: 100 });
}

/** Orientation for the board: 'white' (user plays White) or 'black' (flipped). */
export const orientationArbitrary = fc.constantFrom('white', 'black');

/** Board width in CSS pixels, 200 to 1200. */
export const boardWidthArbitrary = fc.integer({ min: 200, max: 1200 });

export function orientation(seed = 1) {
	return seededRandom(seed)() < 0.5 ? 'white' : 'black';
}

export function boardWidth(seed = 1) {
	return 200 + Math.floor(seededRandom(seed)() * 1001);
}
