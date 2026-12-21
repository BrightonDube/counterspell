// Plays one carry plan on the clock. Each frame it applies the board hooks that have come due,
// once each and in plan order, and publishes the hand frame for drawing. Runes module:
// `frame` and `active` are reactive, and the clock and frame scheduler are injected for tests.

import { frameAt, headGazeAt, lookAt } from './carry-frame.js';

/** @typedef {import('./types.js').CarryPlan} CarryPlan */
/** @typedef {import('./types.js').Hook} Hook */
/** @typedef {import('./types.js').Orientation} Orientation */

/**
 * @typedef {{ orientation?: Orientation | (() => Orientation),
 *   small?: boolean | (() => boolean),
 *   applyHook: (hook: Hook) => void, onReveal?: () => void, onDone?: () => void }} CarryOptions
 */

/**
 * One drawn frame: the hand frame from frameAt plus the pupil look and the head gaze.
 * @typedef {ReturnType<typeof frameAt> & {look: {x: number, y: number}, headGaze: {x: number, tilt: number}}} CarryFrame
 */

/**
 * @param {{ now?: () => number, requestFrame?: (cb: () => void) => number, cancelFrame?: (id: number) => void }} [clock]
 */
export function createCarryRunner({
  now = () => performance.now(),
  requestFrame = (cb) => requestAnimationFrame(cb),
  cancelFrame = (id) => cancelAnimationFrame(id)
} = {}) {
  /** @type {CarryFrame | null} The frame being drawn, or null when no carry runs. */
  let frame = $state.raw(null);
  let active = $state.raw(false);

  /** @type {CarryPlan | null} */
  let plan = null;
  /** @type {CarryOptions | null} */
  let opts = null;
  let t0 = 0;
  /** Hooks with `at` at or before this time have already run. */
  let doneUpTo = -Infinity;
  /** @type {number | null} */
  let rafId = null;

  /**
   * Read an option that may be a plain value or a getter, on every frame.
   * @template {Orientation | boolean} T
   * @param {T | (() => T) | undefined} value
   * @param {T} fallback
   * @returns {T}
   */
  function read(value, fallback) {
    if (typeof value === 'function') return value();
    return value ?? fallback;
  }

  /**
   * Apply every hook whose time is after the last applied time and at or before `t`.
   * @param {number} t
   */
  function applyDueHooks(t) {
    if (!plan || !opts) return;
    for (const hook of plan.hooks) {
      if (hook.at > doneUpTo && hook.at <= t) {
        opts.applyHook(hook);
        if (hook.type === 'reveal') opts.onReveal?.();
      }
    }
    doneUpTo = Math.max(doneUpTo, t);
  }

  /**
   * The frame at time t, with the live orientation and size and the pupil and head look.
   * @param {number} t
   * @returns {CarryFrame | null}
   */
  function frameFor(t) {
    if (!plan || !opts) return null;
    const live = {
      ...plan,
      orientation: read(opts.orientation, plan.orientation),
      small: read(opts.small, plan.small)
    };
    return {
      ...frameAt(live, t),
      look: lookAt(live, t),
      headGaze: headGazeAt(live, t)
    };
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
    if (!active || !plan) return;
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
   * @param {CarryPlan} nextPlan a plan from planCarry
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
