// Feature: workspace-v3, Property 12: submission rows report only the item's own fields
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { SubmissionHistoryItem } from '../submissions/types';
import { submissionRow } from './submission-rows';

const iso = fc
  .integer({ min: 1_700_000_000_000, max: 1_900_000_000_000 })
  .map((ms) => new Date(ms).toISOString());
const count = fc.option(fc.nat({ max: 99 }), { nil: null });

const itemArb = fc
  .record({
    id: fc.uuid(),
    mode: fc.constantFrom('run' as const, 'submit' as const),
    status: fc.constantFrom('queued', 'running', 'completed'),
    verdict: fc.option(
      fc.constantFrom('accepted', 'wrong_answer', 'time_limit'),
      { nil: null }
    ),
    passed: count,
    total: count,
    createdAt: iso,
    finishedAt: fc.option(iso, { nil: null })
  })
  .map(
    (v) =>
      ({
        ...v,
        lang: 'python',
        problemSlug: 'two-sum',
        problem: null,
        score: null
      }) as unknown as SubmissionHistoryItem
  );

describe('Property 12: submissionRow', () => {
  it('uses only the item fields for the mode, verdict, counts and time', () => {
    fc.assert(
      fc.property(itemArb, (item) => {
        const row = submissionRow(item, [
          { id: 'python', displayName: 'Python', maxSourceBytes: 65536 }
        ]);
        expect(row.modeLabel).toBe(item.mode === 'submit' ? 'Submit' : 'Run');
        if (item.verdict === null) expect(row.verdictKind).toBe('queued');
        if (item.passed !== null && item.total !== null)
          expect(row.counts).toBe(`${item.passed}/${item.total}`);
        else expect(row.counts).toBeNull();
        expect(row.whenIso).toBe(item.finishedAt ?? item.createdAt);
        expect(row.verdictLabel).not.toBe('');
      }),
      { numRuns: 100 }
    );
  });
});
