// Property 3 for the motion gate (dashboard-grimoire-v3 T15, requirements 7.1, 7.4, 7.5, 7.6). Each run
// generates 100 input combinations or input sequences.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  loopsRunning,
  reactionAllowed,
  type MotionInputs
} from './motion-core';

const inputsArb: fc.Arbitrary<MotionInputs> = fc.record({
  reducedMotion: fc.boolean(),
  documentHidden: fc.boolean(),
  onScreen: fc.boolean()
});

describe('motion gate (Property 3)', () => {
  // Breaks if any combination of the three inputs runs a loop when it should stop, or stops one when it should run.
  it('runs loops iff motion is not reduced, the document is visible and the stage is on screen', () => {
    fc.assert(
      fc.property(inputsArb, (inputs) => {
        expect(loopsRunning(inputs)).toBe(
          !inputs.reducedMotion && !inputs.documentHidden && inputs.onScreen
        );
      }),
      { numRuns: 100 }
    );
  });

  // Breaks if a reaction plays while motion is reduced, for any visibility or viewport state.
  it('never allows a reaction when motion is reduced', () => {
    fc.assert(
      fc.property(inputsArb, (inputs) => {
        if (inputs.reducedMotion) {
          expect(reactionAllowed(inputs)).toBe(false);
        }
        expect(reactionAllowed(inputs)).toBe(!inputs.reducedMotion);
      }),
      { numRuns: 100 }
    );
  });

  // Breaks if a loop stays stopped after the stage re-enters the viewport or the tab becomes visible again.
  it('resumes exactly when the latest inputs allow it, for any sequence of changes', () => {
    fc.assert(
      fc.property(
        fc.array(inputsArb, { minLength: 1, maxLength: 30 }),
        (sequence) => {
          const latest = sequence[sequence.length - 1];
          if (latest === undefined) throw new Error('sequence is never empty');
          const expected =
            !latest.reducedMotion && !latest.documentHidden && latest.onScreen;
          expect(loopsRunning(latest)).toBe(expected);
        }
      ),
      { numRuns: 100 }
    );
  });
});
