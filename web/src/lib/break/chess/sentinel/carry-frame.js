// Frame function for the Skull Sentinel carry: given a plan and a time, where are
// the hands and the carried pieces, in board units. Pure functions only.

import { gripAnchors, handWidthUnits, squareCell } from './geometry.js';

/** @typedef {import('./types.js').CarryPlan} CarryPlan */
/** @typedef {import('./types.js').Segment} Segment */
/** @typedef {import('./types.js').HandSide} HandSide */
/** @typedef {import('./types.js').BoardPoint} BoardPoint */
/** @typedef {import('./types.js').Orientation} Orientation */
/** @typedef {import('./types.js').Hook} Hook */

/**
 * Clamp a number to [0, 1].
 * @param {number} x
 * @returns {number}
 */
function clamp01(x) {
  return Math.min(1, Math.max(0, x));
}

/**
 * CSS-style cubic-bezier easing curve. Returns f(x) for x in [0, 1].
 * Solves x(t) by bisection, then returns y(t).
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @returns {(x: number) => number}
 */
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  /** @param {number} t */
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  /** @param {number} t */
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  /** @param {number} x */
  const curve = (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (sampleX(mid) < x) lo = mid;
      else hi = mid;
    }
    return sampleY((lo + hi) / 2);
  };
  return curve;
}

/**
 * Smoothstep easing: 3x² − 2x³, clamped to [0, 1].
 * @param {number} x
 * @returns {number}
 */
export function smoothstep(x) {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

/**
 * Point on a carry arc from a to b at progress s. The arc rises by `arc` board units at s = 0.5,
 * peaking at a height of `arc` above the straight line (a smaller v, since v grows downward).
 * @param {BoardPoint} a
 * @param {BoardPoint} b
 * @param {number} s progress, clamped to [0, 1]
 * @param {number} [arc] peak lift in board units
 * @returns {BoardPoint}
 */
export function arcPoint(a, b, s, arc = 0) {
  const t = clamp01(s);
  return {
    u: a.u + (b.u - a.u) * t,
    v: a.v + (b.v - a.v) * t - arc * Math.sin(Math.PI * t)
  };
}

/**
 * The phase each hand is in at time t. Outside every segment a hand is 'grip'.
 * @param {CarryPlan} plan
 * @param {number} t
 * @returns {{left: string, right: string}}
 */
export function phaseAt(plan, t) {
  /** @param {Segment[]} segments */
  const phaseOf = (segments) => {
    const hit = segments.find((s) => t >= s.start && t < s.end);
    return hit ? hit.phase : 'grip';
  };
  return {
    left: phaseOf(plan.segments.left),
    right: phaseOf(plan.segments.right)
  };
}

/**
 * How many carried pieces are in the air at time t.
 * A piece is in the air from its track start (inclusive) to its end (exclusive).
 * @param {CarryPlan} plan
 * @param {number} t
 * @returns {number}
 */
export function airborneAt(plan, t) {
  return plan.tracks.filter((track) => t >= track.start && t < track.end)
    .length;
}

/** Phases where the hand is holding or moving a piece. Their hand width is the pinch width. */
const IN_MOTION = new Set([
  'reach',
  'grasp_lift',
  'carry',
  'place',
  'pluck',
  'carry_off'
]);
const REACH_EASE = cubicBezier(0.2, 0.9, 0.25, 1.15);
export const GRIP_RAIL = 0.32;

/**
 * Easing per phase: the reach snaps, the rest is smooth.
 * @param {string} phase
 * @param {number} x
 * @returns {number}
 */
function easeFor(phase, x) {
  return phase === 'reach' ? REACH_EASE(x) : smoothstep(x);
}

/**
 * Where one hand is at time t, in board units.
 * Outside every segment the hand rests on its grip anchor.
 * @param {Segment[]} segments
 * @param {HandSide} hand
 * @param {number} t
 * @param {boolean} small
 * @returns {{pos: BoardPoint, width: number, phase: string}}
 */
function handAt(segments, hand, t, small) {
  const hit = segments.find((s) => t >= s.start && t < s.end);
  const width = IN_MOTION.has(hit ? hit.phase : 'grip')
    ? handWidthUnits('pinch', small)
    : handWidthUnits('grip', small);
  if (!hit) {
    return { pos: { ...gripAnchors(GRIP_RAIL)[hand] }, width, phase: 'grip' };
  }
  const p = (t - hit.start) / (hit.end - hit.start);
  const pos = arcPoint(hit.from, hit.to, easeFor(hit.phase, p), hit.lift);
  return { pos, width, phase: hit.phase };
}

/**
 * The full frame at time t, in board units (1 unit = 1 square).
 * @param {CarryPlan} plan a plan from planCarry
 * @param {number} t milliseconds from the start of the plan
 * @returns {{t: number, hands: Record<HandSide, {pos: BoardPoint, width: number, phase: string}>, pieces: Array<{symbol: string, u: number, v: number}>, phase: {left: string, right: string}}}
 */
export function frameAt(plan, t) {
  const hands = {
    left: handAt(plan.segments.left, 'left', t, plan.small),
    right: handAt(plan.segments.right, 'right', t, plan.small)
  };
  const pieces = [];
  for (const track of plan.tracks) {
    if (t < track.start || t >= track.end) continue;
    const p = (t - track.start) / (track.end - track.start);
    const pos = arcPoint(track.from, track.to, smoothstep(p), track.lift);
    const swapped =
      track.swap &&
      t >= track.swap.at &&
      t < track.swap.at + track.swap.duration;
    pieces.push({
      symbol: swapped && track.swap ? track.swap.symbol : track.symbol,
      u: pos.u,
      v: pos.v
    });
  }
  return { t, hands, pieces, phase: phaseAt(plan, t) };
}

/** Pupils lead the head by this many milliseconds (motion spec: 180 to 250 ms). */
export const PUPIL_LEAD_MS = 200;
/** Rest gaze height (pupils low in the sockets). */
const REST_Y = 0.7;

/**
 * Pupil look for a cell on screen. x runs -1 (far left) to 1 (far right) with 7/8 of the file range.
 * y runs 0 (top) to 1 (bottom) and grows with the on-screen row.
 * @param {number} col 0..7 on screen
 * @param {number} row 0..7 on screen
 * @returns {{x: number, y: number}}
 */
function lookFromCell(col, row) {
  return { x: ((col - 3.5) / 3.5) * (7 / 8), y: 0.35 + 0.6 * (row / 7) };
}

/**
 * Pupil look for a square, in the given orientation.
 * @param {string} square
 * @param {Orientation} [orientation]
 * @returns {{x: number, y: number}}
 */
export function lookFromSquare(square, orientation = 'white') {
  const { col, row } = squareCell(square, orientation);
  return lookFromCell(col, row);
}

/**
 * Clamp a number to the range [lo, hi].
 * @param {number} x
 * @param {number} lo
 * @param {number} hi
 * @returns {number}
 */
function clampTo(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x));
}

/**
 * Where the pupils point at time t.
 * During a carry they follow the carried piece as it will be PUPIL_LEAD_MS later.
 * Before the lift they look at the origin square; afterwards at the destination; then rest.
 * @param {CarryPlan} plan
 * @param {number} t
 * @returns {{x: number, y: number}}
 */
export function lookAt(plan, t) {
  const lead = t + PUPIL_LEAD_MS;
  const carried = plan.tracks.find((tr) => lead >= tr.start && lead < tr.end);
  if (carried) {
    const p = (lead - carried.start) / (carried.end - carried.start);
    const pos = arcPoint(carried.from, carried.to, smoothstep(p), carried.lift);
    return lookFromCell(
      clampTo(Math.floor(pos.u), 0, 7),
      clampTo(Math.floor(pos.v), 0, 7)
    );
  }
  if (t < plan.tracks[0].start)
    return lookFromSquare(plan.move.from, plan.orientation);
  if (t < plan.total) return lookFromSquare(plan.move.to, plan.orientation);
  return { x: 0, y: REST_Y };
}

/**
 * Head tilt and turn that follow the pupils. The turn is half the pupil turn.
 * @param {CarryPlan} plan
 * @param {number} t
 * @returns {{x: number, tilt: number}}
 */
export function headGazeAt(plan, t) {
  const look = lookAt(plan, t);
  return { x: look.x * 0.5, tilt: (look.y - REST_Y) * 6 };
}

/**
 * Clamp a wrist angle to ±35 degrees.
 * @param {number} angle
 * @returns {number}
 */
export function wristAngle(angle) {
  return clampTo(angle, -35, 35);
}

/**
 * Hooks due in the window [fromT, toT], in plan order.
 * @param {CarryPlan} plan
 * @param {number} fromT
 * @param {number} toT
 * @returns {Hook[]}
 */
export function dueHooks(plan, fromT, toT) {
  return plan.hooks.filter((h) => h.at >= fromT && h.at <= toT);
}
