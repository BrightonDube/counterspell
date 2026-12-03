// Turns one chess.js move into a timed carry plan for the Skull Sentinel hands.
// Pure functions only: no DOM, no clock, no Svelte.

import {
  squareUnits,
  hoverUnits,
  gripAnchors,
  handWidthUnits,
  squareCell
} from './geometry.js';

/** @typedef {import('./types.js').Move} Move */
/** @typedef {import('./types.js').Orientation} Orientation */
/** @typedef {import('./types.js').HandSide} HandSide */
/** @typedef {import('./types.js').BoardPoint} BoardPoint */
/** @typedef {import('./types.js').Segment} Segment */
/** @typedef {import('./types.js').Track} Track */
/** @typedef {import('./types.js').Hook} Hook */
/** @typedef {import('./types.js').CarryPlan} CarryPlan */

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
const REQUIRED_FIELDS = /** @type {const} */ ([
  'from',
  'to',
  'piece',
  'color',
  'flags',
  'san',
  'lan'
]);
const FLAG_LETTERS = 'nbecpkq';

/**
 * Piece symbol used by the board sprites, e.g. ('b', 'q') -> 'bq'.
 * @param {string} color
 * @param {string} type
 * @returns {string}
 */
export function pieceSymbol(color, type) {
  return `${color}${type}`;
}

/**
 * The square of the piece removed by a move, or null when nothing is captured.
 * En passant removes the pawn beside the landing square, on the origin rank.
 * @param {Pick<Move, 'from' | 'to' | 'flags'>} move
 * @returns {string | null}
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
    return move.color === 'w'
      ? { from: 'h1', to: 'f1' }
      : { from: 'h8', to: 'f8' };
  }
  if (move.flags.includes('q')) {
    return move.color === 'w'
      ? { from: 'a1', to: 'd1' }
      : { from: 'a8', to: 'd8' };
  }
  return null;
}

/**
 * Classify a move by its chess.js flags.
 * @param {Pick<Move, 'flags'>} move
 * @returns {'quiet'|'capture'|'en_passant'|'castle'|'promotion'|'promotion_capture'}
 */
export function moveKind(move) {
  const f = move.flags;
  if (f.includes('p'))
    return f.includes('c') ? 'promotion_capture' : 'promotion';
  if (f.includes('k') || f.includes('q')) return 'castle';
  if (f.includes('e')) return 'en_passant';
  if (f.includes('c')) return 'capture';
  return 'quiet';
}

/**
 * Check the fields the planner needs. Throws TypeError on a missing field or an unknown flag.
 * @param {Move} move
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
 * @param {Move} move
 * @param {Orientation} orientation
 * @returns {HandSide}
 */
export function chooseHand(move, orientation) {
  const { col } = squareCell(move.from, orientation);
  return col === 7 ? 'left' : 'right';
}

/**
 * One hand segment of a plan.
 * @param {HandSide} hand
 * @param {string} phase
 * @param {number} start
 * @param {number} end
 * @param {BoardPoint} from
 * @param {BoardPoint} to
 * @param {number} [lift]
 * @returns {Segment}
 */
function seg(hand, phase, start, end, from, to, lift = 0) {
  return { hand, phase, start, end, from, to, lift };
}

/** Desktop timings for the moving hand and the off-hand plucks (captures). */
const DESKTOP = {
  reach: [420, 780],
  grasp: [780, 1090],
  carry: [1090, 1610],
  place: [1610, 1900],
  ret: [1900, 2300],
  pluck: [780, 1090],
  carryOff: [1090, 1390],
  offReturn: [1390, 1790],
  offTotal: 2300
};

/** Small-board timings: the off-hand clears the capture first, then the moving hand starts at 1390. */
const SMALL_CAPTURE = {
  reach: [1390, 1750],
  grasp: [1750, 2060],
  carry: [2060, 2580],
  place: [2580, 2870],
  ret: [2870, 3270],
  pluck: [780, 1090],
  carryOff: [1090, 1390],
  offReturn: [1390, 1790],
  offTotal: 3270
};

/**
 * Segments for the moving hand: eyes, reach, lift, carry, place, return.
 * @param {HandSide} hand
 * @param {BoardPoint} grip
 * @param {BoardPoint} pf
 * @param {BoardPoint} pt
 * @param {number} lift
 * @param {typeof DESKTOP | typeof SMALL_CAPTURE} T
 * @returns {Segment[]}
 */
function movingSegments(hand, grip, pf, pt, lift, T) {
  return [
    seg(hand, 'eyes', 0, T.reach[0], grip, grip),
    seg(hand, 'reach', T.reach[0], T.reach[1], grip, pf),
    seg(hand, 'grasp_lift', T.grasp[0], T.grasp[1], pf, pf, lift),
    seg(hand, 'carry', T.carry[0], T.carry[1], pf, pt, lift),
    seg(hand, 'place', T.place[0], T.place[1], pt, pt),
    seg(hand, 'return', T.ret[0], T.ret[1], pt, grip)
  ];
}

/**
 * Common plan builder for quiet moves, captures and en passant.
 * @param {Move} move
 * @param {Orientation} orientation
 * @param {boolean} small
 * @param {string} kind
 * @returns {CarryPlan}
 */
function buildPlan(move, orientation, small, kind) {
  const isCapture =
    kind === 'capture' || kind === 'en_passant' || kind === 'promotion_capture';
  const lift = small ? 0.2 : 0.3;
  const hand = chooseHand(move, orientation);
  const offHand = hand === 'right' ? 'left' : 'right';
  const width = handWidthUnits('pinch', small);
  const grips = gripAnchors(RAIL);
  /** @param {HandSide} h */
  const gripOf = (h) => (h === 'right' ? grips.right : grips.left);
  const hoverFrom = hoverUnits(move.from, orientation, width);
  const hoverTo = hoverUnits(move.to, orientation, width);
  const pf = { u: hoverFrom.u, v: hoverFrom.v };
  const pt = { u: hoverTo.u, v: hoverTo.v };
  const T = isCapture && small ? SMALL_CAPTURE : DESKTOP;
  const useT = isCapture ? T : { ...DESKTOP, offTotal: 2300 };

  // Quiet moves keep the desktop timing even on small boards.
  const movingTimes = isCapture ? useT : { ...DESKTOP, ret: [1900, 2300] };
  const moving = movingSegments(hand, gripOf(hand), pf, pt, lift, movingTimes);
  const total = movingTimes.ret[1];
  const revealAt =
    movingTimes.place[0] +
    (movingTimes.place[1] - movingTimes.place[0]) * REVEAL_FRACTION;
  const from = squareUnits(move.from, orientation);
  const to = squareUnits(move.to, orientation);
  const symbol = pieceSymbol(move.color, move.piece);
  const hooks = [];
  const tracks = [];
  const movingStart = movingTimes.grasp[0];
  hooks.push({ at: movingStart, type: 'hide', square: move.from });
  /** @type {Track} */
  const carried = {
    symbol,
    start: movingStart,
    end: movingTimes.place[1],
    from,
    to,
    lift
  };
  if (move.promotion) {
    // The carried pawn turns into the promoted piece while it is held, before it is placed.
    carried.swap = {
      at: movingTimes.place[0],
      duration: 180,
      symbol: pieceSymbol(move.color, move.promotion)
    };
  }
  tracks.push(carried);

  /** @type {Segment[]} */
  let offSegments = [
    seg(offHand, 'grip', 0, total, gripOf(offHand), gripOf(offHand))
  ];
  /** @type {{at: number, duration: number} | null} */
  let offHandFade = null;
  if (isCapture) {
    const cap = capturedSquare(move);
    if (cap === null) {
      throw new RangeError(`capture move has no captured square: ${move.san}`);
    }
    const cp = hoverUnits(cap, orientation, width);
    const pc = { u: cp.u, v: cp.v };
    const side = squareCell(cap, orientation).col <= 3 ? -0.5 : 8.5;
    const edge = { u: side, v: pc.v };
    const capSymbol = pieceSymbol(
      move.color === 'w' ? 'b' : 'w',
      String(move.captured)
    );
    const cc = squareUnits(cap, orientation);
    const offTotal = T.offTotal;
    offSegments = [
      seg(
        offHand,
        'grip',
        0,
        T.pluck[0] - 360,
        gripOf(offHand),
        gripOf(offHand)
      ),
      seg(offHand, 'reach', T.pluck[0] - 360, T.pluck[0], gripOf(offHand), pc),
      seg(offHand, 'pluck', T.pluck[0], T.pluck[1], pc, pc, lift),
      seg(offHand, 'carry_off', T.carryOff[0], T.carryOff[1], pc, edge, lift),
      seg(
        offHand,
        'return',
        T.offReturn[0],
        T.offReturn[1],
        edge,
        gripOf(offHand)
      ),
      seg(
        offHand,
        'grip',
        T.offReturn[1],
        offTotal,
        gripOf(offHand),
        gripOf(offHand)
      )
    ];
    offHandFade = { at: T.offReturn[1], duration: 300 };
    hooks.push({ at: T.pluck[0], type: 'clear', square: cap });
    tracks.push({
      symbol: capSymbol,
      start: T.pluck[0],
      end: T.carryOff[1],
      from: cc,
      to: { u: side, v: pc.v },
      lift
    });
  }
  const revealSymbol = move.promotion
    ? pieceSymbol(move.color, move.promotion)
    : symbol;
  hooks.push({
    at: revealAt,
    type: 'reveal',
    square: move.to,
    symbol: revealSymbol
  });

  const movingSide = hand === 'right' ? 'right' : 'left';
  const restingSide = movingSide === 'right' ? 'left' : 'right';
  /** @type {Record<HandSide, Segment[]>} */
  const segments = { left: [], right: [] };
  segments[movingSide] = moving;
  segments[restingSide] = offSegments;
  return {
    move: { from: move.from, to: move.to, color: move.color, kind },
    orientation,
    small,
    hand,
    total: isCapture ? T.offTotal : total,
    tracks,
    hooks,
    offHandFade,
    segments
  };
}

/**
 * Castling: the king is carried as a quiet move, then the same hand carries the rook.
 * Only one piece is in the air at a time. The rook carry is lower than the king's.
 * @param {Move} move
 * @param {Orientation} orientation
 * @param {boolean} small
 * @returns {CarryPlan}
 */
function buildCastlePlan(move, orientation, small) {
  const hand = chooseHand(move, orientation);
  const width = handWidthUnits('pinch', small);
  const grips = gripAnchors(RAIL);
  const grip = hand === 'right' ? grips.right : grips.left;
  const offHand = hand === 'right' ? 'left' : 'right';
  const offGrip = offHand === 'right' ? grips.right : grips.left;
  const rook = castleRook(move);
  if (!rook)
    throw new RangeError(`castle move has no rook squares: ${move.san}`);
  const kingFrom = hoverUnits(move.from, orientation, width);
  const kingTo = hoverUnits(move.to, orientation, width);
  const rookFrom = hoverUnits(rook.from, orientation, width);
  const rookTo = hoverUnits(rook.to, orientation, width);
  const pf = { u: kingFrom.u, v: kingFrom.v };
  const pt = { u: kingTo.u, v: kingTo.v };
  const rf = { u: rookFrom.u, v: rookFrom.v };
  const rt = { u: rookTo.u, v: rookTo.v };
  const kingLift = 0.3;
  const rookLift = 0.1;
  const moving = [
    seg(hand, 'eyes', 0, 420, grip, grip),
    seg(hand, 'reach', 420, 780, grip, pf),
    seg(hand, 'grasp_lift', 780, 1090, pf, pf, kingLift),
    seg(hand, 'carry', 1090, 1610, pf, pt, kingLift),
    seg(hand, 'place', 1610, 1900, pt, pt),
    seg(hand, 'hold', 1900, 2200, pt, pt),
    seg(hand, 'reach', 2200, 2500, pt, rf),
    seg(hand, 'grasp_lift', 2500, 2750, rf, rf, 0.15),
    seg(hand, 'carry', 2750, 3150, rf, rt, rookLift),
    seg(hand, 'place', 3150, 3400, rt, rt),
    seg(hand, 'return', 3400, 3800, rt, grip)
  ];
  const kingRevealAt = 1610 + 0.8 * (1900 - 1610);
  const rookRevealAt = 3150 + 0.8 * (3400 - 3150);
  const kingSymbol = pieceSymbol(move.color, 'k');
  const rookSymbol = pieceSymbol(move.color, 'r');
  /** @type {Record<HandSide, Segment[]>} */
  const segments = { left: [], right: [] };
  segments[hand] = moving;
  segments[offHand] = [seg(offHand, 'grip', 0, 3800, offGrip, offGrip)];
  return {
    move: { from: move.from, to: move.to, color: move.color, kind: 'castle' },
    orientation,
    small,
    hand,
    total: 3800,
    tracks: [
      {
        symbol: kingSymbol,
        start: 780,
        end: 1900,
        from: squareUnits(move.from, orientation),
        to: squareUnits(move.to, orientation),
        lift: kingLift
      },
      {
        symbol: rookSymbol,
        start: 2500,
        end: 3400,
        from: squareUnits(rook.from, orientation),
        to: squareUnits(rook.to, orientation),
        lift: rookLift
      }
    ],
    hooks: [
      { at: 780, type: 'hide', square: move.from },
      { at: kingRevealAt, type: 'set', square: move.to, symbol: kingSymbol },
      { at: 2500, type: 'hide', square: rook.from },
      { at: rookRevealAt, type: 'reveal', square: rook.to, symbol: rookSymbol }
    ],
    offHandFade: null,
    segments
  };
}

/**
 * Build the timed carry plan for one move.
 * @param {Move} move chess.js verbose move
 * @param {{orientation?: Orientation, small?: boolean}} [options]
 * @returns {CarryPlan}
 */
export function planCarry(move, { orientation = 'white', small = false } = {}) {
  validate(move);
  const kind = moveKind(move);
  if (
    kind === 'quiet' ||
    kind === 'capture' ||
    kind === 'en_passant' ||
    kind === 'promotion' ||
    kind === 'promotion_capture'
  ) {
    return buildPlan(move, orientation, small, kind);
  }
  if (kind === 'castle') {
    return buildCastlePlan(move, orientation, small);
  }
  throw new RangeError(`move kind not planned yet: ${kind}`);
}
