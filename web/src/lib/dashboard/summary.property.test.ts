// Property 5 for the dashboard summary (dashboard-grimoire-v3 T14, requirement 11.4). Each run generates
// 100 activity histories. Cutoff dates come from `subtractUtcMonths`, which the heatmap also uses.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { subtractUtcMonths } from './heatmap';
import { summariseActivity } from './summary';
import type { ActivityDayStats } from './types';

const DAY_MS = 86_400_000;
const FIRST_DAY = Date.UTC(2023, 0, 1);

/** Turns a day offset from 2023-01-01 into a UTC calendar date string. */
function dayAt(offset: number): string {
  return new Date(FIRST_DAY + offset * DAY_MS).toISOString().slice(0, 10);
}

const historyArb = fc.uniqueArray(
  fc.record({
    offset: fc.integer({ min: 0, max: 1460 }),
    distinctProblems: fc.integer({ min: 0, max: 3 })
  }),
  { selector: (row) => row.offset, maxLength: 80 }
);

describe('summariseActivity (Property 5)', () => {
  // Breaks if the 12-month window is wrong at any boundary, or counts a day with no distinct problem.
  it('counts the days d with cutoff < d <= today and at least one distinct problem', () => {
    fc.assert(
      fc.property(
        historyArb,
        fc.integer({ min: 0, max: 1460 }),
        (history, todayOffset) => {
          const today = dayAt(todayOffset);
          const cutoff = subtractUtcMonths(today, 12);
          const stats: ActivityDayStats[] = history.map((row) => ({
            date: dayAt(row.offset),
            distinctProblems: row.distinctProblems,
            completedSubmits: row.distinctProblems,
            acceptedSubmits: 0,
            attempts: null
          }));
          const expected = stats.filter(
            (day) =>
              cutoff < day.date && day.date <= today && day.distinctProblems > 0
          ).length;

          expect(summariseActivity(stats, today).activeDays12Months).toBe(
            expected
          );
        }
      ),
      { numRuns: 100 }
    );
  });
});
