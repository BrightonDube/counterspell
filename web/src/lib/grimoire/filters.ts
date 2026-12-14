// dashboard-grimoire-v3 T50-T52: the Grimoire filter model (Requirements 17.1-17.8). Pure functions only, so the
// rules can be tested without rendering. All parts combine with AND. Topics also combine with AND.
import type { CatalogueProblem } from '../catalogue/types';
import type { CatalogueView } from './catalogue-view';

export type DifficultyFilter = 'all' | 'easy' | 'medium' | 'hard';
/** `unsolved` matches every row that is not solved: unattempted, attempted, or `null` for anonymous callers. */
export type StatusFilter = 'any' | 'unsolved' | 'solved';

export interface FilterState {
  /** Free text. It is trimmed when used, not when typed. */
  search: string;
  difficulty: DifficultyFilter;
  status: StatusFilter;
  /** A track slug, or null for every school. */
  school: string | null;
  /** Concept slugs. A problem must carry every selected topic. */
  topics: readonly string[];
}

export const DEFAULT_FILTERS: FilterState = {
  search: '',
  difficulty: 'all',
  status: 'any',
  school: null,
  topics: []
};

/** True when a problem satisfies every non-default part of the filter. */
export function matches(
  problem: CatalogueProblem,
  filters: FilterState
): boolean {
  if (filters.difficulty !== 'all' && problem.difficulty !== filters.difficulty)
    return false;
  if (filters.status === 'solved' && problem.status !== 'solved') return false;
  if (filters.status === 'unsolved' && problem.status === 'solved')
    return false;
  if (filters.school !== null && problem.track.slug !== filters.school)
    return false;
  for (const topic of filters.topics) {
    if (!problem.concepts.some((concept) => concept.slug === topic))
      return false;
  }
  const needle = filters.search.trim().toLowerCase();
  if (needle === '') return true;
  return (
    problem.title.toLowerCase().includes(needle) ||
    problem.track.name.toLowerCase().includes(needle) ||
    problem.concepts.some((concept) =>
      concept.name.toLowerCase().includes(needle)
    )
  );
}

/** Names used to label chips. Lookups come from the catalogue, so they never invent a label. */
export interface NameLookup {
  schoolName(slug: string): string;
  topicName(slug: string): string;
}

export type ChipKey =
  'search' | 'difficulty' | 'status' | 'school' | `topic:${string}`;

export interface FilterChip {
  key: ChipKey;
  label: string;
  removeLabel: string;
}

const DIFFICULTY_LABELS: Record<Exclude<DifficultyFilter, 'all'>, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard'
};

const STATUS_LABELS: Record<Exclude<StatusFilter, 'any'>, string> = {
  unsolved: 'Unsolved',
  solved: 'Solved'
};

/** One chip per non-default part, and one chip per selected topic. */
export function activeChips(
  filters: FilterState,
  names: NameLookup
): FilterChip[] {
  const chips: FilterChip[] = [];
  const add = (key: ChipKey, label: string) =>
    chips.push({ key, label, removeLabel: `Remove filter: ${label}` });
  const needle = filters.search.trim();
  if (needle !== '') add('search', `Search: ${needle}`);
  if (filters.difficulty !== 'all') {
    add('difficulty', `Difficulty: ${DIFFICULTY_LABELS[filters.difficulty]}`);
  }
  if (filters.status !== 'any')
    add('status', `Status: ${STATUS_LABELS[filters.status]}`);
  if (filters.school !== null)
    add('school', `School: ${names.schoolName(filters.school)}`);
  for (const topic of filters.topics) {
    add(`topic:${topic}`, names.topicName(topic));
  }
  return chips;
}

/** Resets only the part of the filter that the chip stands for. */
export function removeChip(filters: FilterState, key: ChipKey): FilterState {
  if (key === 'search') return { ...filters, search: '' };
  if (key === 'difficulty') return { ...filters, difficulty: 'all' };
  if (key === 'status') return { ...filters, status: 'any' };
  if (key === 'school') return { ...filters, school: null };
  const topic = key.slice('topic:'.length);
  return {
    ...filters,
    topics: filters.topics.filter((slug) => slug !== topic)
  };
}

/** Every part back to its default. */
export function clearAll(): FilterState {
  return { ...DEFAULT_FILTERS, topics: [] };
}

/**
 * Applies the `?concept=` query parameter. A known concept slug is added to the topic filter once. An unknown or
 * missing value leaves the state unchanged.
 */
export function applyConceptParam(
  filters: FilterState,
  param: string | null,
  known: ReadonlySet<string>
): FilterState {
  if (param === null || !known.has(param)) return filters;
  if (filters.topics.includes(param)) return filters;
  return { ...filters, topics: [...filters.topics, param] };
}

/**
 * The school slugs that start open. With a non-empty search, every school that holds a match is open, whatever the
 * user collapsed by hand. Without a search, every school is open except the ones the user collapsed.
 */
export function expandedSchools(
  view: CatalogueView,
  filters: FilterState,
  manual: ReadonlySet<string>
): Set<string> {
  if (filters.search.trim() !== '') {
    return new Set(
      view.groups
        .filter((group) => group.rows.length > 0)
        .map((group) => group.slug)
    );
  }
  return new Set(
    view.schools
      .map((school) => school.slug)
      .filter((slug) => !manual.has(slug))
  );
}
