// Property 7 for the dashboard difficulty breakdown (dashboard-grimoire-v3 T34, requirements 11.5 and 11.6).
// Each run generates 100 count triples. Widths come from `difficultyDistribution`, the same function the strip uses.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { difficultyDistribution } from './summary';

const countsArb = fc.record({
  easy: fc.integer({ min: 0, max: 500 }),
  medium: fc.integer({ min: 0, max: 500 }),
  hard: fc.integer({ min: 0, max: 500 })
});

describe('difficulty breakdown widths', () => {
  // Feature: dashboard-grimoire-v3, Property 7: segment widths are count / total * 100 and sum to 100 when total > 0
  it('gives each segment count over total and sums to 100 when there are solved spells', () => {
    fc.assert(
      fc.property(countsArb, (counts) => {
        const total = counts.easy + counts.medium + counts.hard;
        const slices = difficultyDistribution(counts, total);
        if (total === 0) {
          expect(slices.every((slice) => slice.percent === 0)).toBe(true);
          return;
        }
        for (const slice of slices) {
          expect(slice.percent).toBeCloseTo(
            (counts[slice.difficulty] / total) * 100,
            9
          );
        }
        const sum = slices.reduce((acc, slice) => acc + slice.percent, 0);
        expect(sum).toBeCloseTo(100, 6);
      }),
      { numRuns: 100 }
    );
  });

  // Breaks if the breakdown divides by the wrong total, so an empty catalogue shows NaN widths.
  it('gives a zero width to every segment when nothing is solved', () => {
    const slices = difficultyDistribution({ easy: 0, medium: 0, hard: 0 }, 0);
    expect(slices.map((slice) => slice.percent)).toEqual([0, 0, 0]);
  });
});
