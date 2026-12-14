// dashboard-grimoire-v3 T48-T49: the Grimoire view model (Requirements 15.2, 15.4, 15.7, 15.8). Pure functions only.
// Groups keep the API's first-seen order. Rows inside a group are sorted unsolved first.
import type { CatalogueProblem } from '../catalogue/types';
import { matches, type FilterState } from './filters';

export interface SchoolSummary {
  slug: string;
  name: string;
  solved: number;
  total: number;
}

export interface SchoolGroup extends SchoolSummary {
  /** Rows that pass the filters, unsolved first. */
  rows: CatalogueProblem[];
}

export interface TopicCount {
  slug: string;
  name: string;
  count: number;
}

export interface CatalogueView {
  /** Schools with at least one matching row, in first-seen API order. Counts come from every loaded problem. */
  groups: SchoolGroup[];
  /** Every school in the loaded catalogue, in first-seen order. */
  schools: SchoolSummary[];
  /** Every concept in the loaded catalogue, most common first, then by name. */
  topics: TopicCount[];
  /** Problems that pass the filters. */
  matchCount: number;
  /** Problems with status `solved` across the loaded catalogue. */
  masteredCount: number;
}

/**
 * Stable sort that puts every non-solved row before every solved row. Rows with the same solved-ness keep their
 * input order. The input array is not changed.
 */
export function sortUnsolvedFirst<T extends CatalogueProblem>(
  rows: readonly T[]
): T[] {
  const rank = (problem: CatalogueProblem) =>
    problem.status === 'solved' ? 1 : 0;
  return [...rows].sort((a, b) => rank(a) - rank(b));
}

/** Builds the school groups, school totals, topic counts and match count for the Grimoire page. */
export function buildCatalogueView(
  problems: readonly CatalogueProblem[],
  filters: FilterState
): CatalogueView {
  const schoolOrder: SchoolSummary[] = [];
  const schoolBySlug = new Map<string, SchoolSummary>();
  const topicBySlug = new Map<string, TopicCount>();
  let masteredCount = 0;

  for (const problem of problems) {
    const slug = problem.track.slug;
    let school = schoolBySlug.get(slug);
    if (!school) {
      school = { slug, name: problem.track.name, solved: 0, total: 0 };
      schoolBySlug.set(slug, school);
      schoolOrder.push(school);
    }
    school.total += 1;
    if (problem.status === 'solved') {
      school.solved += 1;
      masteredCount += 1;
    }
    for (const concept of problem.concepts) {
      const topic = topicBySlug.get(concept.slug) ?? {
        slug: concept.slug,
        name: concept.name,
        count: 0
      };
      topic.count += 1;
      topicBySlug.set(concept.slug, topic);
    }
  }

  const matching = problems.filter((problem) => matches(problem, filters));
  const groups: SchoolGroup[] = [];
  for (const school of schoolOrder) {
    const rows = matching.filter(
      (problem) => problem.track.slug === school.slug
    );
    if (rows.length === 0) continue;
    groups.push({ ...school, rows: sortUnsolvedFirst(rows) });
  }

  const topics = [...topicBySlug.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  );

  return {
    groups,
    schools: schoolOrder.map((school) => ({ ...school })),
    topics,
    matchCount: matching.length,
    masteredCount
  };
}
