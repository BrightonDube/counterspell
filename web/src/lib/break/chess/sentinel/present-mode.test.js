import { describe, expect, it } from 'vitest';

import { planCarry } from './carry-plan.js';
import { resolvePresentation } from './present-mode.js';

/** @typedef {import('./types.js').Move} Move */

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
/** @type {Move} */
const E4XD5 = {
  from: 'e4',
  to: 'd5',
  color: 'w',
  flags: 'c',
  piece: 'p',
  san: 'exd5',
  lan: 'e4d5'
};

/** Inputs where every gate is open, so each test can close one gate at a time. */
const OPEN = {
  reviewing: false,
  reducedMotion: false,
  reactionAllowed: true,
  handsAvailable: true,
  spriteReady: true,
  boardMeasured: true
};

/**
 * The steps of a snap result. Fails the test when the mode is not snap.
 * @param {ReturnType<typeof resolvePresentation>} result
 */
function stepsOf(result) {
  if (result.mode !== 'snap')
    throw new Error(`expected snap mode, got ${result.mode}`);
  return result.steps;
}

describe('resolvePresentation', () => {
  it('shows no board change while the user reviews history', () => {
    const plan = planCarry(E7E5);
    expect(
      resolvePresentation({ ...OPEN, reviewing: true }, E7E5, plan)
    ).toEqual({ mode: 'review' });
  });

  it('snaps under reduced motion: reveal, then a static hand beat and the grip', () => {
    const plan = planCarry(E7E5);
    const result = resolvePresentation(
      { ...OPEN, reducedMotion: true },
      E7E5,
      plan
    );
    expect(result.mode).toBe('snap');
    expect(stepsOf(result)).toEqual([
      { type: 'reveal' },
      { type: 'hand_at', hand: 'right', square: 'e5', ms: 400 },
      { type: 'hand_grip' }
    ]);
  });

  it('snaps when reactions are not allowed, even without reduced motion', () => {
    const plan = planCarry(E7E5);
    const result = resolvePresentation(
      { ...OPEN, reactionAllowed: false },
      E7E5,
      plan
    );
    expect(result.mode).toBe('snap');
  });

  it('clears the captured square before the single reveal in snap mode', () => {
    const plan = planCarry(E4XD5);
    const steps = stepsOf(
      resolvePresentation({ ...OPEN, reducedMotion: true }, E4XD5, plan)
    );
    expect(steps[0]).toEqual({ type: 'clear', square: 'd5' });
    expect(steps.filter((s) => s.type === 'reveal')).toHaveLength(1);
    expect(steps.findIndex((s) => s.type === 'clear')).toBeLessThan(
      steps.findIndex((s) => s.type === 'reveal')
    );
  });

  it('drops the hand steps in snap mode when hands are off', () => {
    const plan = planCarry(E7E5);
    const result = resolvePresentation(
      { ...OPEN, reducedMotion: true, handsAvailable: false },
      E7E5,
      plan
    );
    expect(stepsOf(result)).toEqual([{ type: 'reveal' }]);
  });

  it('slides when hands are unavailable', () => {
    const plan = planCarry(E7E5);
    expect(
      resolvePresentation({ ...OPEN, handsAvailable: false }, E7E5, plan)
    ).toEqual({ mode: 'slide' });
  });

  it('slides when the board is not measured', () => {
    const plan = planCarry(E7E5);
    expect(
      resolvePresentation({ ...OPEN, boardMeasured: false }, E7E5, plan)
    ).toEqual({ mode: 'slide' });
  });

  it('snaps with no hand step while the sprite is not ready', () => {
    const plan = planCarry(E7E5);
    const result = resolvePresentation(
      { ...OPEN, spriteReady: false },
      E7E5,
      plan
    );
    expect(result.mode).toBe('snap');
    const steps = stepsOf(result);
    expect(steps.some((s) => s.type === 'hand_at')).toBe(false);
    expect(steps).toEqual([{ type: 'reveal' }]);
  });

  it('carries with the plan when every gate is open', () => {
    const plan = planCarry(E7E5);
    expect(resolvePresentation(OPEN, E7E5, plan)).toEqual({
      mode: 'carry',
      plan
    });
  });

  it('checks reviewing before reduced motion', () => {
    const plan = planCarry(E7E5);
    expect(
      resolvePresentation(
        { ...OPEN, reviewing: true, reducedMotion: true },
        E7E5,
        plan
      )
    ).toEqual({
      mode: 'review'
    });
  });
});
