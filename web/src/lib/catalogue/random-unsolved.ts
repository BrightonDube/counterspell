// dashboard-grimoire-v3 T31: picks a random problem the learner has not solved yet (Requirements 10.4, 17.9, 17.10).
// The random source is a parameter, so the picker is deterministic under test. It never calls Math.random itself.
import type { CatalogueProblem } from './types';

/** The problems the learner has not solved: attempted or never tried. Solved and anonymous entries are left out. */
export function unsolvedPool(
  problems: readonly CatalogueProblem[]
): CatalogueProblem[] {
  return problems.filter(
    (problem) =>
      problem.status === 'attempted' || problem.status === 'unattempted'
  );
}

/**
 * Returns a random unsolved problem, or null when there is none. `rng` returns a value in [0, 1). The value i / k
 * selects the i-th element of a pool of k problems.
 */
export function pickRandomUnsolved(
  problems: readonly CatalogueProblem[],
  rng: () => number
): CatalogueProblem | null {
  const pool = unsolvedPool(problems);
  if (pool.length === 0) return null;
  const index = Math.min(Math.floor(rng() * pool.length), pool.length - 1);
  return pool[index] ?? null;
}
