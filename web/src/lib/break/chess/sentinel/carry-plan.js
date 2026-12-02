// Turns one chess.js move into a timed carry plan for the Skull Sentinel hands.
// Pure functions only: no DOM, no clock, no Svelte.

import { squareUnits, hoverUnits, gripAnchors, handWidthUnits, squareCell } from './geometry.js';

/** Phase boundaries in milliseconds for a quiet move (desktop). */
export const TIMINGS = {
	eyes: [0, 420],
	reach: [420, 780],
	grasp_lift: [780, 1090],
	carry: [1090, 1610],
	place: [1610, 1900],
	return: [1900, 2300]
};

/** Fraction of the place phase at which the official board piece is revealed. */
const REVEAL_FRACTION = 0.8;
/** Rail height in board units, used for the grip anchors. */
const RAIL = 0.32;
const REQUIRED_FIELDS = ['from', 'to', 'piece', 'color', 'flags', 'san', 'lan'];
const FLAG_LETTERS = 'nbecpkq';

/** Piece symbol used by the board sprites, e.g. ('b', 'q') -> 'bq'. */
export function pieceSymbol(color, type) {
	return `${color}${type}`;
}

/**
 * The square of the piece removed by a move, or null when nothing is captured.
 * En passant removes the pawn beside the landing square, on the origin rank.
 * @param {{from: string, to: string, flags: string}} move
 */
export function capturedSquare(move) {
	if (move.flags.includes('e')) return `${move.to[0]}${move.from[1]}`;
	if (move.flags.includes('c')) return move.to;
	return null;
}

/**
 * Rook start and end squares for a castling move, or null for other moves.
 * @param {{color: 'w'|'b', flags: string}} move
 * @returns {{from: string, to: string} | null}
 */
export function castleRook(move) {
	if (move.flags.includes('k')) {
		return move.color === 'w' ? { from: 'h1', to: 'f1' } : { from: 'h8', to: 'f8' };
	}
	if (move.flags.includes('q')) {
		return move.color === 'w' ? { from: 'a1', to: 'd1' } : { from: 'a8', to: 'd8' };
	}
	return null;
}

/**
 * Classify a move by its chess.js flags.
 * @returns {'quiet'|'capture'|'en_passant'|'castle'|'promotion'|'promotion_capture'}
 */
export function moveKind(move) {
	const f = move.flags;
	if (f.includes('p')) return f.includes('c') ? 'promotion_capture' : 'promotion';
	if (f.includes('k') || f.includes('q')) return 'castle';
	if (f.includes('e')) return 'en_passant';
	if (f.includes('c')) return 'capture';
	return 'quiet';
}

/**
 * Check the fields the planner needs. Throws TypeError on a missing field or an unknown flag.
 * @param {object} move
 */
export function validate(move) {
	if (!move || typeof move !== 'object') {
		throw new TypeError('move must be an object');
	}
	for (const field of REQUIRED_FIELDS) {
		if (move[field] === undefined || move[field] === null) {
			throw new TypeError(`move.${field} is required`);
		}
	}
	for (const flag of move.flags) {
		if (!FLAG_LETTERS.includes(flag)) {
			throw new TypeError(`unknown move flag: ${flag}`);
		}
	}
}

/**
 * The moving hand. Right by default. Left when the origin is on the far right file,
 * because the right hand would have to hover past the board edge (see blockers log).
 * @returns {'left'|'right'}
 */
export function chooseHand(move, orientation) {
	const { col } = squareCell(move.from, orientation);
	return col === 7 ? 'left' : 'right';
}

function seg(hand, phase, start, end, from, to, lift = 0) {
	return { hand, phase, start, end, from, to, lift };
}

/** Plan a quiet move: one piece is picked up, carried and placed. */
function planQuiet(move, orientation, small) {
	const lift = small ? 0.2 : 0.3;
	const hand = chooseHand(move, orientation);
	const width = handWidthUnits('pinch', small);
	const grips = gripAnchors(RAIL);
	const grip = hand === 'right' ? grips.right : grips.left;
	const hoverFrom = hoverUnits(move.from, orientation, width);
	const hoverTo = hoverUnits(move.to, orientation, width);
	const pf = { u: hoverFrom.u, v: hoverFrom.v };
	const pt = { u: hoverTo.u, v: hoverTo.v };
	const t = TIMINGS;

	const moving = [
		seg(hand, 'eyes', t.eyes[0], t.eyes[1], grip, grip),
		seg(hand, 'reach', t.reach[0], t.reach[1], grip, pf),
		seg(hand, 'grasp_lift', t.grasp_lift[0], t.grasp_lift[1], pf, pf, lift),
		seg(hand, 'carry', t.carry[0], t.carry[1], pf, pt, lift),
		seg(hand, 'place', t.place[0], t.place[1], pt, pt),
		seg(hand, 'return', t.return[0], t.return[1], pt, grip)
	];
	const offHand = hand === 'right' ? 'left' : 'right';
	const offGrip = offHand === 'right' ? grips.right : grips.left;
	const resting = [seg(offHand, 'grip', 0, t.return[1], offGrip, offGrip)];

	const revealAt = t.place[0] + (t.place[1] - t.place[0]) * REVEAL_FRACTION;
	const from = squareUnits(move.from, orientation);
	const to = squareUnits(move.to, orientation);
	const symbol = pieceSymbol(move.color, move.piece);

	return {
		move: { from: move.from, to: move.to, color: move.color, kind: 'quiet' },
		orientation,
		small,
		hand,
		total: t.return[1],
		tracks: [{ symbol, start: t.grasp_lift[0], end: t.place[1], from, to, lift }],
		hooks: [
			{ at: t.grasp_lift[0], type: 'hide', square: move.from },
			{ at: revealAt, type: 'reveal', square: move.to, symbol }
		],
		segments: { left: hand === 'left' ? moving : resting, right: hand === 'right' ? moving : resting }
	};
}

/**
 * Build the timed carry plan for one move.
 * @param {object} move chess.js verbose move
 * @param {{orientation?: 'white'|'black', small?: boolean}} [options]
 */
export function planCarry(move, { orientation = 'white', small = false } = {}) {
	validate(move);
	const kind = moveKind(move);
	if (kind !== 'quiet') {
		throw new RangeError(`move kind not planned yet: ${kind}`);
	}
	return planQuiet(move, orientation, small);
}
