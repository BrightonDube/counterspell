// dashboard-grimoire-v3 T55 examples (Requirements 15.10, 17.10, 18.5). Expected values are hand-written.
import { describe, expect, it } from 'vitest';
import type { CatalogueProblem } from '../catalogue/types';
import { continueTarget } from './continue-target';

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

const catalogue = [
  problem('two-sum', 'solved'),
  problem('max-window', 'unattempted'),
  problem('stack-min', 'attempted'),
  problem('balanced', 'unattempted')
];

describe('continueTarget', () => {
  it('picks the newest recent submission whose problem is attempted', () => {
    const recent = [{ problemSlug: 'two-sum' }, { problemSlug: 'stack-min' }];
    expect(continueTarget(recent, catalogue)).toBe('stack-min');
  });

  it('skips recent problems that are already solved', () => {
    const recent = [{ problemSlug: 'two-sum' }];
    expect(continueTarget(recent, catalogue)).toBe('max-window');
  });

  it('falls back to the first unattempted problem in catalogue order when nothing recent is attempted', () => {
    expect(continueTarget([], catalogue)).toBe('max-window');
  });

  it('returns null for an anonymous caller', () => {
    expect(continueTarget(null, catalogue)).toBeNull();
  });

  it('returns null when there is no candidate', () => {
    const solvedOnly = [problem('two-sum', 'solved')];
    expect(continueTarget([{ problemSlug: 'two-sum' }], solvedOnly)).toBeNull();
    expect(continueTarget([], [])).toBeNull();
  });
});
