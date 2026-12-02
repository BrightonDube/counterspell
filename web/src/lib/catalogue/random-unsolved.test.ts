// dashboard-grimoire-v3 T31: the random unsolved picker (Requirements 10.4, 17.9, 17.10). Each test names the break
// it catches. The random source is injected, so no test calls Math.random.
import { describe, expect, it } from 'vitest';
import type { CatalogueProblem } from './types';
import { pickRandomUnsolved, unsolvedPool } from './random-unsolved';

function problem(
  slug: string,
  status: CatalogueProblem['status']
): CatalogueProblem {
  return {
    slug,
    title: slug,
    difficulty: 'easy',
    track: { slug: 'arrays', name: 'Arrays' },
    concepts: [],
    status
  };
}

describe('unsolvedPool', () => {
  // Breaks if a solved problem is offered as a practice target, or an anonymous (null status) problem is.
  it('keeps only attempted and unattempted problems', () => {
    const pool = unsolvedPool([
      problem('a', 'solved'),
      problem('b', 'attempted'),
      problem('c', 'unattempted'),
      problem('d', null)
    ]);
    expect(pool.map((p) => p.slug)).toEqual(['b', 'c']);
  });
});

describe('pickRandomUnsolved', () => {
  // Breaks if an empty pool still returns a problem, which would send the learner to a missing page.
  it('returns null when no problem is attempted or unattempted', () => {
    expect(pickRandomUnsolved([problem('a', 'solved')], () => 0.5)).toBeNull();
    expect(pickRandomUnsolved([], () => 0.5)).toBeNull();
  });

  // Breaks if the picker is not driven by the injected source, so a seeded test cannot be repeated.
  it('returns the i-th pool element for the rng value i over k', () => {
    const problems = [
      problem('a', 'solved'),
      problem('b', 'attempted'),
      problem('c', 'unattempted'),
      problem('d', 'attempted')
    ];
    const pool = ['b', 'c', 'd'];
    for (let i = 0; i < pool.length; i += 1) {
      const picked = pickRandomUnsolved(problems, () => i / pool.length);
      expect(picked?.slug).toBe(pool[i]);
    }
  });
});
