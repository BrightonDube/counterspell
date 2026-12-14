// dashboard-grimoire-v3 T55: picks the spell the "Continue" button opens (Requirements 15.10, 17.10, 18.5).
// Pure. The caller passes the recent submissions (or null for an anonymous visitor) and the loaded catalogue.
import type { CatalogueProblem } from '../catalogue/types';

/** The minimal recent-submission shape this picker reads. */
export interface RecentSlug {
  problemSlug: string;
}

/**
 * Returns the slug to continue. The newest recent submission whose catalogue status is `attempted` wins. Otherwise
 * the first `unattempted` problem in catalogue order. Anonymous callers (`recent` null) and an empty result return null.
 */
export function continueTarget(
  recent: readonly RecentSlug[] | null,
  problems: readonly CatalogueProblem[]
): string | null {
  if (recent === null) return null;
  const attempted = new Set(
    problems.filter((p) => p.status === 'attempted').map((p) => p.slug)
  );
  const newest = recent.find((submission) =>
    attempted.has(submission.problemSlug)
  );
  if (newest) return newest.problemSlug;
  const firstUnattempted = problems.find((p) => p.status === 'unattempted');
  return firstUnattempted?.slug ?? null;
}
