// dashboard-grimoire-v3 T50-T52 examples (Requirements 17.1-17.8). Expected values are hand-written.
import { describe, expect, it } from 'vitest';
import type { CatalogueProblem } from '../catalogue/types';
import {
  activeChips,
  applyConceptParam,
  clearAll,
  DEFAULT_FILTERS,
  expandedSchools,
  matches,
  removeChip,
  type FilterState
} from './filters';
import { buildCatalogueView } from './catalogue-view';

const twoSum: CatalogueProblem = {
  slug: 'two-sum',
  title: 'Two Sum',
  difficulty: 'easy',
  track: { slug: 'arrays', name: 'Arrays' },
  concepts: [{ slug: 'hash-maps', name: 'Hash maps' }],
  status: 'solved'
};
const slidingMax: CatalogueProblem = {
  slug: 'sliding-max',
  title: 'Sliding Maximum',
  difficulty: 'hard',
  track: { slug: 'arrays', name: 'Arrays' },
  concepts: [
    { slug: 'sliding-window', name: 'Sliding window' },
    { slug: 'hash-maps', name: 'Hash maps' }
  ],
  status: 'attempted'
};
const bracket: CatalogueProblem = {
  slug: 'bracket-check',
  title: 'Bracket Check',
  difficulty: 'medium',
  track: { slug: 'stacks', name: 'Stacks' },
  concepts: [{ slug: 'stacks', name: 'Stacks' }],
  status: null
};

const names = {
  schoolName: (slug: string) => (slug === 'arrays' ? 'Arrays' : 'Stacks'),
  topicName: (slug: string) => (slug === 'hash-maps' ? 'Hash maps' : slug)
};

describe('DEFAULT_FILTERS and clearAll', () => {
  it('starts with every part set to its default', () => {
    expect(DEFAULT_FILTERS).toEqual({
      search: '',
      difficulty: 'all',
      status: 'any',
      school: null,
      topics: []
    });
    expect(clearAll()).toEqual(DEFAULT_FILTERS);
  });
});

describe('matches', () => {
  it('searches title, track name and concept names case-insensitively on trimmed text', () => {
    const f = (search: string): FilterState => ({ ...DEFAULT_FILTERS, search });
    expect(matches(twoSum, f('  TWO  '))).toBe(true);
    expect(matches(bracket, f('stacks'))).toBe(true);
    expect(matches(slidingMax, f('sliding'))).toBe(true);
    expect(matches(twoSum, f('sliding'))).toBe(false);
  });

  it('treats an unsolved filter as matching attempted and anonymous (null) rows, but not solved', () => {
    const unsolved: FilterState = { ...DEFAULT_FILTERS, status: 'unsolved' };
    expect(matches(twoSum, unsolved)).toBe(false);
    expect(matches(slidingMax, unsolved)).toBe(true);
    expect(matches(bracket, unsolved)).toBe(true);
  });

  it('matches no row for the solved filter when the caller is anonymous', () => {
    const solved: FilterState = { ...DEFAULT_FILTERS, status: 'solved' };
    expect(matches(bracket, solved)).toBe(false);
  });

  it('combines difficulty, school and topics with AND, and topics must all be present', () => {
    const f: FilterState = {
      ...DEFAULT_FILTERS,
      difficulty: 'hard',
      school: 'arrays',
      topics: ['hash-maps', 'sliding-window']
    };
    expect(matches(slidingMax, f)).toBe(true);
    expect(matches(slidingMax, { ...f, topics: ['hash-maps', 'stacks'] })).toBe(
      false
    );
    expect(matches(twoSum, { ...f, difficulty: 'easy' })).toBe(false);
  });
});

describe('activeChips and removeChip', () => {
  it('builds one chip per active part and one per topic, with accessible remove labels', () => {
    const f: FilterState = {
      search: ' hash ',
      difficulty: 'easy',
      status: 'any',
      school: 'arrays',
      topics: ['hash-maps']
    };
    expect(activeChips(f, names)).toEqual([
      {
        key: 'search',
        label: 'Search: hash',
        removeLabel: 'Remove filter: Search: hash'
      },
      {
        key: 'difficulty',
        label: 'Difficulty: Easy',
        removeLabel: 'Remove filter: Difficulty: Easy'
      },
      {
        key: 'school',
        label: 'School: Arrays',
        removeLabel: 'Remove filter: School: Arrays'
      },
      {
        key: 'topic:hash-maps',
        label: 'Hash maps',
        removeLabel: 'Remove filter: Hash maps'
      }
    ]);
  });

  it('resets only the part that the chip stands for', () => {
    const f: FilterState = {
      search: 'x',
      difficulty: 'hard',
      status: 'solved',
      school: 'arrays',
      topics: ['hash-maps', 'stacks']
    };
    expect(removeChip(f, 'difficulty')).toEqual({ ...f, difficulty: 'all' });
    expect(removeChip(f, 'topic:hash-maps')).toEqual({
      ...f,
      topics: ['stacks']
    });
  });
});

describe('applyConceptParam and expandedSchools', () => {
  const known = new Set(['hash-maps']);

  it('adds a known concept slug once and ignores unknown or missing values', () => {
    const start = DEFAULT_FILTERS;
    const once = applyConceptParam(start, 'hash-maps', known);
    expect(once.topics).toEqual(['hash-maps']);
    expect(applyConceptParam(once, 'hash-maps', known)).toBe(once);
    expect(applyConceptParam(start, 'unknown', known)).toBe(start);
    expect(applyConceptParam(start, null, known)).toBe(start);
  });

  it('opens every school with a match while searching, even when the user collapsed it', () => {
    const problems = [twoSum, slidingMax, bracket];
    const f: FilterState = { ...DEFAULT_FILTERS, search: 'bracket' };
    const view = buildCatalogueView(problems, f);
    expect([...expandedSchools(view, f, new Set(['stacks']))]).toEqual([
      'stacks'
    ]);
  });

  it('opens every school except the ones the user collapsed when no search is active', () => {
    const problems = [twoSum, bracket];
    const view = buildCatalogueView(problems, DEFAULT_FILTERS);
    expect([
      ...expandedSchools(view, DEFAULT_FILTERS, new Set(['stacks']))
    ]).toEqual(['arrays']);
  });
});
