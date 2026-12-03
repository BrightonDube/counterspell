// Property 6 for the random unsolved picker (dashboard-grimoire-v3 T31, requirements 10.4, 17.9, 17.10). Each run
// generates 200 catalogues. The oracle keeps the pool with a plain filter, written from the rule, not from the code.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { CatalogueProblem, SolveStatus } from './types';
import { pickRandomUnsolved } from './random-unsolved';

const statusArb = fc.constantFrom<SolveStatus | null>(
  'solved',
  'attempted',
  'unattempted',
  null
);

const problemArb = fc
  .record({
    slug: fc.stringMatching(/^[a-z]{1,6}$/),
    status: statusArb
  })
  .map(({ slug, status }): CatalogueProblem => ({
    slug,
    title: slug,
    difficulty: 'easy',
    track: { slug: 'arrays', name: 'Arrays' },
    concepts: [],
    status
  }));

describe('pickRandomUnsolved (Property 6)', () => {
  // Breaks if a pick ever falls outside the unsolved pool, for any random value in [0, 1).
  it('always returns a problem from the unsolved pool, or null when the pool is empty', () => {
    fc.assert(
      fc.property(
        fc.array(problemArb, { maxLength: 20 }),
        fc.double({ min: 0, max: 0.999999, noNaN: true }),
        (problems, roll) => {
          const pool = problems.filter(
            (p) => p.status === 'attempted' || p.status === 'unattempted'
          );
          const picked = pickRandomUnsolved(problems, () => roll);
          if (pool.length === 0) {
            expect(picked).toBeNull();
          } else {
            expect(pool).toContain(picked);
          }
        }
      ),
      { numRuns: 200 }
    );
  });
});
