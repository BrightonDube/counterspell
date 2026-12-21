// dashboard-grimoire-v3 T48-T49 examples (Requirements 15.2, 15.4, 15.7, 15.8). Expected values are hand-written.
import { describe, expect, it } from 'vitest';
import type { CatalogueProblem } from '../catalogue/types';
import { DEFAULT_FILTERS } from './filters';
import { buildCatalogueView, sortUnsolvedFirst } from './catalogue-view';

function problem(
  slug: string,
  track: string,
  status: CatalogueProblem['status'],
  concepts: string[] = []
): CatalogueProblem {
  return {
    slug,
    title: slug,
    difficulty: 'easy',
    track: { slug: track, name: track.toUpperCase() },
    concepts: concepts.map((c) => ({ slug: c, name: c })),
    status
  };
}

const catalogue: CatalogueProblem[] = [
  problem('two-sum', 'arrays', 'solved', ['hash-maps']),
  problem('stack-min', 'stacks', 'attempted', ['stacks']),
  problem('max-window', 'arrays', 'unattempted', [
    'sliding-window',
    'hash-maps'
  ]),
  problem('balanced', 'stacks', null, ['stacks'])
];

describe('buildCatalogueView', () => {
  it('groups problems by school in first-seen order with correct totals', () => {
    const view = buildCatalogueView(catalogue, DEFAULT_FILTERS);
    expect(view.groups.map((g) => g.slug)).toEqual(['arrays', 'stacks']);
    expect(view.groups[0]).toMatchObject({ solved: 1, total: 2 });
    expect(view.groups[1]).toMatchObject({ solved: 0, total: 2 });
  });

  it('counts mastered problems as the solved rows', () => {
    expect(buildCatalogueView(catalogue, DEFAULT_FILTERS).masteredCount).toBe(
      1
    );
  });

  it('counts how many problems carry each topic, most common first', () => {
    const view = buildCatalogueView(catalogue, DEFAULT_FILTERS);
    expect(view.topics).toEqual([
      { slug: 'hash-maps', name: 'hash-maps', count: 2 },
      { slug: 'stacks', name: 'stacks', count: 2 },
      { slug: 'sliding-window', name: 'sliding-window', count: 1 }
    ]);
  });

  it('reports the match count and sorts each group unsolved first', () => {
    const view = buildCatalogueView(catalogue, DEFAULT_FILTERS);
    expect(view.matchCount).toBe(4);
    expect(view.groups[0].rows.map((p) => p.slug)).toEqual([
      'max-window',
      'two-sum'
    ]);
  });

  it('returns no groups for an empty catalogue', () => {
    const view = buildCatalogueView([], DEFAULT_FILTERS);
    expect(view).toEqual({
      groups: [],
      schools: [],
      topics: [],
      matchCount: 0,
      masteredCount: 0
    });
  });
});

describe('sortUnsolvedFirst', () => {
  it('moves solved rows to the end and keeps the input array unchanged', () => {
    const input = [catalogue[0], catalogue[1], catalogue[2]];
    const sorted = sortUnsolvedFirst(input);
    expect(sorted.map((p) => p.slug)).toEqual([
      'stack-min',
      'max-window',
      'two-sum'
    ]);
    expect(input.map((p) => p.slug)).toEqual([
      'two-sum',
      'stack-min',
      'max-window'
    ]);
  });
});
