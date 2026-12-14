// Feature: workspace-v3, Property 18: decorative loops stay within the budget and stop under reduced motion
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { activeLoops, LOOP_BUDGET, type LoopInputs } from './loop-budget';
import { loopsRunning } from './motion-core';

const inputArb: fc.Arbitrary<LoopInputs> = fc.record({
  motion: fc.record({
    reducedMotion: fc.boolean(),
    documentHidden: fc.boolean(),
    onScreen: fc.boolean()
  }),
  muted: fc.boolean(),
  ghostSearching: fc.boolean(),
  railVisible: fc.boolean(),
  bandVisible: fc.boolean()
});

describe('Property 18: decorative loops stay within the budget and stop under reduced motion', () => {
  it('keeps within the budget, follows each gate, and is empty when loops are not running', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const groups = activeLoops(input);
        const scenes = groups.filter((group) => group === 'rail-scene').length;
        const others = groups.length - scenes;
        expect(scenes).toBeLessThanOrEqual(LOOP_BUDGET.scenes);
        expect(others).toBeLessThanOrEqual(LOOP_BUDGET.others);

        if (!loopsRunning(input.motion)) {
          expect(groups).toEqual([]);
          return;
        }
        expect(groups.includes('wraith')).toBe(input.ghostSearching);
        expect(groups.includes('familiar-bob')).toBe(!input.muted);
        expect(groups.includes('rail-scene')).toBe(input.railVisible);
        expect(groups.includes('band-fog')).toBe(input.bandVisible);
      }),
      { numRuns: 100 }
    );
  });
});
