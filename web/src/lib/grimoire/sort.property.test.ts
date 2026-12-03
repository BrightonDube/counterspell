// Property 9 (dashboard-grimoire-v3 T49, Requirement 15.7): sortUnsolvedFirst is a stable permutation with every
// non-solved row before every solved row. The oracle is a plain two-bucket split written from the rule.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { CatalogueProblem, SolveStatus } from '../catalogue/types';
import { sortUnsolvedFirst } from './catalogue-view';

const statusArb = fc.constantFrom<SolveStatus | null>(
  'solved',
  'attempted',
  'unattempted',
  null
);

const rowArb = fc.record({
  slug: fc.stringMatching(/^[a-z]{1,6}$/),
  status: statusArb
});

/** Builds rows whose `index` records their input position, so stability can be checked. */
const rowsArb = fc.array(rowArb, { maxLength: 40 }).map((records) =>
  records.map(
    ({ slug, status }, index): CatalogueProblem & { index: number } => ({
      slug: `${slug}-${index}`,
      title: slug,
      difficulty: 'easy',
      track: { slug: 'arrays', name: 'Arrays' },
      concepts: [],
      status,
      index
    })
  )
);

describe('sortUnsolvedFirst (Property 9)', () => {
  // Breaks if a solved row lands before an unsolved one, if a row is lost or duplicated, or if equal rows swap.
  it('is a stable permutation with every unsolved row before every solved row', () => {
    fc.assert(
      fc.property(rowsArb, (rows) => {
        const sorted = sortUnsolvedFirst(rows);

        expect([...sorted].sort((a, b) => a.index - b.index)).toEqual(rows);

        const unsolved = rows.filter((r) => r.status !== 'solved');
        const solved = rows.filter((r) => r.status === 'solved');
        expect(sorted).toEqual([...unsolved, ...solved]);
      })
    );
  });
});
