// Plays one carry plan on the clock. Each frame it applies the board hooks that have come due,
// once each and in plan order, and publishes the hand frame for drawing. Runes module:
// `frame` and `active` are reactive, and the clock and frame scheduler are injected for tests.

import { frameAt, headGazeAt, lookAt } from './carry-frame.js';

/**
 * @typedef {{ orientation?: 'white'|'black' | (() => 'white'|'black'),
 *   small?: boolean | (() => boolean),
 *   applyHook: (hook: object) => void, onReveal?: () => void, onDone?: () => void }} CarryOptions
 */

/**
 * @param {{ now?: () => number, requestFrame?: (cb: () => void) => number, cancelFrame?: (id: number) => void }} [clock]
 */
export function createCarryRunner({
	now = () => performance.now(),
	requestFrame = (cb) => requestAnimationFrame(cb),
	cancelFrame = (id) => cancelAnimationFrame(id)
} = {}) {
	/** The frame being drawn, or null when no carry runs. */
	let frame = $state.raw(null);
	let active = $state.raw(false);

	let plan = null;
	/** @type {CarryOptions | null} */
	let opts = null;
	let t0 = 0;
	/** Hooks with `at` at or before this time have already run. */
	let doneUpTo = -Infinity;
	/** @type {number | null} */
	let rafId = null;

	/** Read an option that may be a plain value or a getter, on every frame. */
	function read(value, fallback) {
		if (typeof value === 'function') return value();
		return value ?? fallback;
	}

	/** Apply every hook whose time is after the last applied time and at or before `t`. */
	function applyDueHooks(t) {
		for (const hook of plan.hooks) {
			if (hook.at > doneUpTo && hook.at <= t) {
				opts.applyHook(hook);
				if (hook.type === 'reveal') opts.onReveal?.();
			}
		}
		doneUpTo = Math.max(doneUpTo, t);
	}

	/** The frame at time t, with the live orientation and size and the pupil and head look. */
	function frameFor(t) {
		const live = {
			...plan,
			orientation: read(opts.orientation, plan.orientation),
			small: read(opts.small, plan.small)
		};
		return { ...frameAt(live, t), look: lookAt(live, t), headGaze: headGazeAt(live, t) };
	}

	/** Stop the clock and forget the carry, without running hooks or callbacks. */
	function stop() {
		if (rafId !== null) cancelFrame(rafId);
		rafId = null;
		active = false;
		plan = null;
		opts = null;
		frame = null;
	}

	/** Run every remaining hook, then stop and report done. */
	function finish() {
		const done = opts?.onDone;
		applyDueHooks(Infinity);
		stop();
		done?.();
	}

	function tick() {
		rafId = null;
		if (!active) return;
		const t = now() - t0;
		if (t >= plan.total) {
			finish();
			return;
		}
		applyDueHooks(t);
		frame = frameFor(t);
		rafId = requestFrame(tick);
	}

	/** Run the rest of the carry at once: every remaining hook in order, then done. */
	function finishNow() {
		if (!active) return;
		finish();
	}

	/** Stop without running any further hook. The caller resets the board itself. */
	function cancel() {
		stop();
	}

	/**
	 * Start a carry. A carry that is still running is finished first.
	 * @param {object} nextPlan a plan from planCarry
	 * @param {CarryOptions} options
	 */
	function play(nextPlan, options) {
		if (active) finishNow();
		plan = nextPlan;
		opts = options;
		t0 = now();
		doneUpTo = -Infinity;
		active = true;
		rafId = requestFrame(tick);
	}

	return {
		get frame() {
			return frame;
		},
		get active() {
			return active;
		},
		play,
		finishNow,
		cancel
	};
}
