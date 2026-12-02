// Frame function for the Skull Sentinel carry: given a plan and a time, where are
// the hands and the carried pieces, in board units. Pure functions only.

/** Clamp a number to [0, 1]. */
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
	const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
	const sampleY = (t) => ((ay * t + by) * t + cy) * t;
	return (x) => {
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
}

/** Smoothstep easing: 3x² − 2x³, clamped to [0, 1]. */
export function smoothstep(x) {
	const t = clamp01(x);
	return t * t * (3 - 2 * t);
}

/**
 * Point on a carry arc from a to b at progress s. The arc rises by `arc` board units at s = 0.5,
 * peaking at a height of `arc` above the straight line (a smaller v, since v grows downward).
 * @param {{u:number, v:number}} a
 * @param {{u:number, v:number}} b
 * @param {number} s progress, clamped to [0, 1]
 * @param {number} arc peak lift in board units
 * @returns {{u:number, v:number}}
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
 * @returns {{left: string, right: string}}
 */
export function phaseAt(plan, t) {
	const phaseOf = (segments) => {
		const hit = segments.find((s) => t >= s.start && t < s.end);
		return hit ? hit.phase : 'grip';
	};
	return { left: phaseOf(plan.segments.left), right: phaseOf(plan.segments.right) };
}

/**
 * How many carried pieces are in the air at time t.
 * A piece is in the air from its track start (inclusive) to its end (exclusive).
 */
export function airborneAt(plan, t) {
	return plan.tracks.filter((track) => t >= track.start && t < track.end).length;
}

import { gripAnchors, handWidthUnits } from './geometry.js';

/** Phases where the hand is holding or moving a piece. Their hand width is the pinch width. */
const IN_MOTION = new Set(['reach', 'grasp_lift', 'carry', 'place', 'pluck', 'carry_off']);
const REACH_EASE = cubicBezier(0.2, 0.9, 0.25, 1.15);
const GRIP_RAIL = 0.32;

/** Easing per phase: the reach snaps, the rest is smooth. */
function easeFor(phase, x) {
	return phase === 'reach' ? REACH_EASE(x) : smoothstep(x);
}

/**
 * Where one hand is at time t, in board units.
 * Outside every segment the hand rests on its grip anchor.
 */
function handAt(segments, hand, t, small) {
	const hit = segments.find((s) => t >= s.start && t < s.end);
	const width = IN_MOTION.has(hit ? hit.phase : 'grip') ? handWidthUnits('pinch', small) : handWidthUnits('grip', small);
	if (!hit) {
		return { pos: { ...gripAnchors(GRIP_RAIL)[hand] }, width, phase: 'grip' };
	}
	const p = (t - hit.start) / (hit.end - hit.start);
	const pos = arcPoint(hit.from, hit.to, easeFor(hit.phase, p), hit.lift);
	return { pos, width, phase: hit.phase };
}

/**
 * The full frame at time t, in board units (1 unit = 1 square).
 * @param {object} plan a plan from planCarry
 * @param {number} t milliseconds from the start of the plan
 * @returns {{t: number, hands: object, pieces: Array<{symbol: string, u: number, v: number}>, phase: {left: string, right: string}}}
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
		const swapped = track.swap && t >= track.swap.at && t < track.swap.at + track.swap.duration;
		pieces.push({ symbol: swapped ? track.swap.symbol : track.symbol, u: pos.u, v: pos.v });
	}
	return { t, hands, pieces, phase: phaseAt(plan, t) };
}
