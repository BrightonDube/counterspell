// Properties 10-12 for the Grimoire filter model (dashboard-grimoire-v3 T51, T52; Requirements 17.3-17.8, 18.2).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { CatalogueProblem, SolveStatus } from '../catalogue/types';
import {
  activeChips,
  applyConceptParam,
  clearAll,
  DEFAULT_FILTERS,
  expandedSchools,
  matches,
  removeChip,
  type ChipKey,
  type FilterState
} from './filters';
import { buildCatalogueView } from './catalogue-view';

const TRACKS = [
  { slug: 'arrays', name: 'Arrays' },
  { slug: 'stacks', name: 'Stacks' }
];
const CONCEPTS = [
  { slug: 'hash-maps', name: 'Hash maps' },
  { slug: 'stacks', name: 'Stacks' },
  { slug: 'sliding-window', name: 'Sliding window' }
];
const statusArb = fc.constantFrom<SolveStatus | null>(
  'solved',
  'attempted',
  'unattempted',
  null
);

const problemArb = fc
  .record({
    slug: fc.stringMatching(/^[a-z]{1,6}$/),
    title: fc.stringMatching(/^[a-z ]{1,12}$/),
    difficulty: fc.constantFrom<CatalogueProblem['difficulty']>(
      'easy',
      'medium',
      'hard'
    ),
    track: fc.constantFrom(...TRACKS),
    concepts: fc.uniqueArray(fc.constantFrom(...CONCEPTS), {
      maxLength: 3,
      selector: (c) => c.slug
    }),
    status: statusArb
  })
  .map((p): CatalogueProblem => p);

const filterArb = fc.record({
  search: fc.constantFrom('', ' ', 'hash', 'STACK', 'win', 'zz'),
  difficulty: fc.constantFrom<FilterState['difficulty']>(
    'all',
    'easy',
    'medium',
    'hard'
  ),
  status: fc.constantFrom<FilterState['status']>('any', 'unsolved', 'solved'),
  school: fc.constantFrom<string | null>(null, 'arrays', 'stacks'),
  topics: fc.uniqueArray(
    fc.constantFrom('hash-maps', 'stacks', 'sliding-window'),
    { maxLength: 2 }
  )
});

const names = {
  schoolName: (slug: string) =>
    TRACKS.find((t) => t.slug === slug)?.name ?? slug,
  topicName: (slug: string) =>
    CONCEPTS.find((c) => c.slug === slug)?.name ?? slug
};

describe('filter properties (Property 10)', () => {
  // Breaks if a filter part is ignored, if a topic is matched with OR, or if chips and results disagree.
  it('returns exactly the problems that match every non-default part, with matching chip and count', () => {
    fc.assert(
      fc.property(
        fc.array(problemArb, { maxLength: 30 }),
        filterArb,
        (problems, filters) => {
          const expected = problems.filter((p) => {
            const needle = filters.search.trim().toLowerCase();
            if (
              filters.difficulty !== 'all' &&
              p.difficulty !== filters.difficulty
            )
              return false;
            if (filters.status === 'solved' && p.status !== 'solved')
              return false;
            if (filters.status === 'unsolved' && p.status === 'solved')
              return false;
            if (filters.school !== null && p.track.slug !== filters.school)
              return false;
            if (
              !filters.topics.every((t) => p.concepts.some((c) => c.slug === t))
            )
              return false;
            if (needle === '') return true;
            return (
              p.title.toLowerCase().includes(needle) ||
              p.track.name.toLowerCase().includes(needle) ||
              p.concepts.some((c) => c.name.toLowerCase().includes(needle))
            );
          });
          const result = problems.filter((p) => matches(p, filters));
          expect(result).toEqual(expected);

          const view = buildCatalogueView(problems, filters);
          expect(view.matchCount).toBe(result.length);

          const trimmed = filters.search.trim();
          const nonDefaultParts =
            (trimmed !== '' ? 1 : 0) +
            (filters.difficulty !== 'all' ? 1 : 0) +
            (filters.status !== 'any' ? 1 : 0) +
            (filters.school !== null ? 1 : 0);
          expect(activeChips(filters, names)).toHaveLength(
            nonDefaultParts + filters.topics.length
          );
        }
      )
    );
  });

  // Breaks if removing one chip resets another part, or if clearAll leaves any part set.
  it('removing a chip resets only its part, and clearAll returns the defaults', () => {
    fc.assert(
      fc.property(filterArb, (filters) => {
        for (const chip of activeChips(filters, names)) {
          const key = chip.key as ChipKey;
          const after = removeChip(filters, key);
          const expected: FilterState =
            key === 'search'
              ? { ...filters, search: '' }
              : key === 'difficulty'
                ? { ...filters, difficulty: 'all' }
                : key === 'status'
                  ? { ...filters, status: 'any' }
                  : key === 'school'
                    ? { ...filters, school: null }
                    : {
                        ...filters,
                        topics: filters.topics.filter(
                          (t) => `topic:${t}` !== key
                        )
                      };
          expect(after).toEqual(expected);
        }
        expect(clearAll()).toEqual(DEFAULT_FILTERS);
      })
    );
  });
});

describe('concept query and school expansion (Properties 11 and 12)', () => {
  // Breaks if a school with a match stays collapsed while a search is active.
  it('with a non-empty search, opens every school that holds a match, whatever the manual collapse set', () => {
    fc.assert(
      fc.property(
        fc.array(problemArb, { maxLength: 30 }),
        fc.stringMatching(/^[a-z]{1,4}$/),
        fc.uniqueArray(fc.constantFrom('arrays', 'stacks'), { maxLength: 2 }),
        (problems, search, manualList) => {
          const filters: FilterState = { ...DEFAULT_FILTERS, search };
          const view = buildCatalogueView(problems, filters);
          const expanded = expandedSchools(view, filters, new Set(manualList));
          const schoolsWithMatch = new Set(
            problems.filter((p) => matches(p, filters)).map((p) => p.track.slug)
          );
          for (const slug of schoolsWithMatch) {
            expect(expanded.has(slug)).toBe(true);
          }
        }
      )
    );
  });

  // Breaks if an unknown slug is added to the topic filter, or if a known slug is dropped.
  it('applyConceptParam adds a known slug once, and returns the state unchanged for anything else', () => {
    const known = new Set(CONCEPTS.map((c) => c.slug));
    fc.assert(
      fc.property(
        filterArb,
        fc.option(fc.stringMatching(/^[a-z-]{1,12}$/), { nil: null }),
        (filters, param) => {
          const after = applyConceptParam(filters, param, known);
          if (param !== null && known.has(param)) {
            expect(after.topics).toContain(param);
            expect(after.topics.filter((t) => t === param)).toHaveLength(1);
          } else {
            expect(after).toBe(filters);
          }
        }
      )
    );
  });
});
