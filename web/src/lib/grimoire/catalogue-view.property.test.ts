// Property 8 (dashboard-grimoire-v3 T48, Requirements 15.2, 15.4, 15.8): grouping preserves every problem and its
// counts. The oracle counts each value directly from the input list, not through the view model.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { CatalogueProblem, SolveStatus } from '../catalogue/types';
import { DEFAULT_FILTERS } from './filters';
import { buildCatalogueView } from './catalogue-view';

const statusArb = fc.constantFrom<SolveStatus | null>(
  'solved',
  'attempted',
  'unattempted',
  null
);
const TRACKS = [
  { slug: 'arrays', name: 'Arrays' },
  { slug: 'stacks', name: 'Stacks' },
  { slug: 'graphs', name: 'Graphs' }
];
const CONCEPTS = [
  { slug: 'hash-maps', name: 'Hash maps' },
  { slug: 'two-pointers', name: 'Two pointers' },
  { slug: 'stacks', name: 'Stacks' }
];

const problemArb = fc
  .record({
    slug: fc.stringMatching(/^[a-z]{1,8}$/),
    track: fc.constantFrom(...TRACKS),
    concepts: fc.uniqueArray(fc.constantFrom(...CONCEPTS), {
      maxLength: 3,
      selector: (c) => c.slug
    }),
    status: statusArb
  })
  .map(({ slug, track, concepts, status }): CatalogueProblem => ({
    slug,
    title: slug,
    difficulty: 'easy',
    track,
    concepts,
    status
  }));

describe('buildCatalogueView (Property 8)', () => {
  // Breaks if a problem lands in two groups, is dropped, or if a count is off by one.
  it('places every problem in exactly one school group and counts it correctly', () => {
    fc.assert(
      fc.property(fc.array(problemArb, { maxLength: 40 }), (problems) => {
        const view = buildCatalogueView(problems, DEFAULT_FILTERS);

        const placed = view.groups.flatMap((g) => g.rows.map((p) => p));
        expect(placed).toHaveLength(problems.length);
        expect(new Set(placed).size).toBe(problems.length);

        // Groups appear in first-seen API order.
        const firstSeen: string[] = [];
        for (const p of problems) {
          if (!firstSeen.includes(p.track.slug)) firstSeen.push(p.track.slug);
        }
        expect(view.groups.map((g) => g.slug)).toEqual(firstSeen);

        for (const group of view.groups) {
          const inSchool = problems.filter((p) => p.track.slug === group.slug);
          expect(group.total).toBe(inSchool.length);
          expect(group.solved).toBe(
            inSchool.filter((p) => p.status === 'solved').length
          );
        }

        expect(view.masteredCount).toBe(
          problems.filter((p) => p.status === 'solved').length
        );

        for (const topic of view.topics) {
          expect(topic.count).toBe(
            problems.filter((p) =>
              p.concepts.some((c) => c.slug === topic.slug)
            ).length
          );
        }
        expect(view.matchCount).toBe(problems.length);
      })
    );
  });
});
