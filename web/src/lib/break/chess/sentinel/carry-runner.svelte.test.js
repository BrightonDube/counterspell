import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { planCarry } from './carry-plan.js';
import { createCarryRunner } from './carry-runner.svelte.js';
import { defined } from './test-arbitraries.js';

/** @typedef {import('./types.js').Move} Move */
/** @typedef {import('./types.js').Hook} Hook */

/** @type {Move} */
const E7E5 = {
  from: 'e7',
  to: 'e5',
  color: 'b',
  flags: 'b',
  piece: 'p',
  san: 'e5',
  lan: 'e7e5'
};

/**
 * A fake clock and frame scheduler. `drive()` runs the one frame callback the runner requested,
 * and `set(t)` moves time forward.
 */
function fakeClock() {
  let time = 0;
  /** @type {(() => void) | null} */
  let pending = null;
  let nextId = 1;
  return {
    now: () => time,
    /** @param {() => void} cb */
    requestFrame(cb) {
      pending = cb;
      return nextId++;
    },
    cancelFrame() {
      pending = null;
    },
    /** @param {number} t */
    set(t) {
      time = t;
    },
    drive() {
      const cb = pending;
      pending = null;
      cb?.();
    }
  };
}

/** Options that record every hook, the reveal count and the done count. */
function recorder() {
  /** @type {Hook[]} */
  const applied = [];
  const log = {
    applied,
    reveals: 0,
    dones: 0,
    options: {
      orientation: /** @type {'white' | 'black'} */ ('white'),
      small: false,
      /** @param {Hook} hook */
      applyHook: (hook) => applied.push(hook),
      onReveal: () => {
        log.reveals++;
      },
      onDone: () => {
        log.dones++;
      }
    }
  };
  return log;
}

describe('carry runner', () => {
  // Feature: chess-bot-v3, Property 15: The runner applies each hook exactly once, in order
  it('applies each hook once in plan order and reveals once, for any increasing frame schedule', () => {
    const plan = planCarry(E7E5);
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 0, max: 2000 }), {
          minLength: 1,
          maxLength: 30
        }),
        (steps) => {
          const clock = fakeClock();
          const runner = createCarryRunner({
            now: clock.now,
            requestFrame: clock.requestFrame,
            cancelFrame: clock.cancelFrame
          });
          const log = recorder();
          runner.play(plan, log.options);
          let t = 0;
          for (const step of steps) {
            t += step;
            clock.set(t);
            clock.drive();
          }
          clock.set(plan.total + 1);
          clock.drive();
          expect(log.applied).toEqual(plan.hooks);
          expect(log.reveals).toBe(1);
          expect(log.dones).toBe(1);
          expect(runner.active).toBe(false);
          expect(runner.frame).toBeNull();
        }
      ),
      { numRuns: 100 }
    );
  });

  it('finishNow mid-carry applies the remaining hooks in order, with none repeated', () => {
    const plan = planCarry(E7E5);
    const clock = fakeClock();
    const runner = createCarryRunner({
      now: clock.now,
      requestFrame: clock.requestFrame,
      cancelFrame: clock.cancelFrame
    });
    const log = recorder();
    runner.play(plan, log.options);
    clock.set(600);
    clock.drive();
    runner.finishNow();
    expect(log.applied).toEqual(plan.hooks);
    expect(log.reveals).toBe(1);
    expect(runner.active).toBe(false);
    expect(runner.frame).toBeNull();
  });

  it('cancel mid-carry runs no further hook and clears the frame', () => {
    const plan = planCarry(E7E5);
    const clock = fakeClock();
    const runner = createCarryRunner({
      now: clock.now,
      requestFrame: clock.requestFrame,
      cancelFrame: clock.cancelFrame
    });
    const log = recorder();
    runner.play(plan, log.options);
    clock.set(600);
    clock.drive();
    const appliedBefore = log.applied.length;
    runner.cancel();
    clock.set(plan.total + 1);
    clock.drive();
    expect(log.applied).toHaveLength(appliedBefore);
    expect(log.reveals).toBe(0);
    expect(runner.frame).toBeNull();
    expect(runner.active).toBe(false);
  });

  it('publishes a frame with the look and head gaze while the carry runs', () => {
    const plan = planCarry(E7E5);
    const clock = fakeClock();
    const runner = createCarryRunner({
      now: clock.now,
      requestFrame: clock.requestFrame,
      cancelFrame: clock.cancelFrame
    });
    runner.play(plan, recorder().options);
    clock.set(1500);
    clock.drive();
    expect(runner.frame).not.toBeNull();
    const frame = defined(runner.frame);
    expect(frame.look).toEqual(
      expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) })
    );
    expect(frame.headGaze).toEqual(
      expect.objectContaining({ x: expect.any(Number) })
    );
  });

  it('finishes the running carry before a new play starts', () => {
    const plan = planCarry(E7E5);
    const clock = fakeClock();
    const runner = createCarryRunner({
      now: clock.now,
      requestFrame: clock.requestFrame,
      cancelFrame: clock.cancelFrame
    });
    const first = recorder();
    runner.play(plan, first.options);
    clock.set(300);
    clock.drive();
    const second = recorder();
    runner.play(plan, second.options);
    expect(first.dones).toBe(1);
    expect(first.applied).toEqual(plan.hooks);
    expect(runner.active).toBe(true);
  });
});
