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

/**
 * Small seeded random generator (mulberry32). Returns a function giving values in [0, 1).
 * @param {number} seed
 */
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
 * @returns {{before: string, move: import('./types.js').Move}}
 */
export function legalMove({ start = 0, plies = 0, seed = 1 } = {}) {
  const rnd = seededRandom(seed);
  const game = new Chess(START_FENS[start % START_FENS.length]);
  for (let i = 0; i < plies; i++) {
    const options = game.moves({ verbose: true });
    if (options.length === 0) break;
    game.move(options[Math.floor(rnd() * options.length)]);
    // A random ply that mates or stalemates leaves no legal move to pick. Take it back, so
    // the position always has a move and the helper never returns an undefined move.
    if (game.moves().length === 0) game.undo();
  }
  const options = game.moves({ verbose: true });
  const move = options[Math.floor(rnd() * options.length)];
  return { before: game.fen(), move: { ...move } };
}

/** How many positions the property arbitrary draws from. */
const POOL_SIZE = 64;

/**
 * Positions for the property arbitrary, built once when the module loads. chess.js is slow to
 * play long random games, so building one per generated case pushed the property tests past
 * their time limit. Each pool entry is a legal position with a legal move, 0 to 16 plies deep.
 */
const LEGAL_POOL = Array.from({ length: POOL_SIZE }, (_, i) =>
  legalMove({
    start: i % START_FENS.length,
    plies: (i * 7) % 17,
    seed: 1000 + i * 97
  })
);

/** fast-check arbitrary that yields {before, move} from the pool of legal positions. */
export const legalMoveArbitrary = fc.constantFrom(...LEGAL_POOL);

/**
 * Run a predicate over 100 generated cases.
 * @template T
 * @param {fc.Arbitrary<T>} arbitrary
 * @param {(value: T) => boolean | void} predicate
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

/**
 * Return the value, or throw when it is null or undefined. Test helper for find() results and
 * optional fields, so a missing value fails the test with a clear error.
 * @template T
 * @param {T | null | undefined} value
 * @returns {T}
 */
export function defined(value) {
  if (value === null || value === undefined)
    throw new Error('expected a value, got ' + value);
  return value;
}
