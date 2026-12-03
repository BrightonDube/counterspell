// Properties 13 and 15 for the candle ledger model (dashboard-grimoire-v3 T36, requirements 12.4, 12.7, 12.9, 12.11).
// Each run generates 100 activity histories. Dates are day offsets from a fixed UTC start, so every date is real.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  buildContributionHeatmap,
  tooltipLines,
  type HeatmapActivityDay,
  type HeatmapDay,
  type HeatmapRangeMonths
} from './heatmap';

const DAY_MS = 86_400_000;
const FIRST_DAY = Date.UTC(2024, 0, 1);

function dateAt(offset: number): string {
  return new Date(FIRST_DAY + offset * DAY_MS).toISOString().slice(0, 10);
}

const historyArb = fc.uniqueArray(
  fc.record({
    offset: fc.integer({ min: 0, max: 900 }),
    distinctProblems: fc.integer({ min: 0, max: 5 }),
    completedSubmits: fc.integer({ min: 0, max: 9 }),
    acceptedSubmits: fc.integer({ min: 0, max: 9 }),
    attempts: fc.option(fc.integer({ min: 0, max: 40 }), { nil: undefined })
  }),
  { selector: (entry) => entry.offset, maxLength: 60 }
);

const rangeArb = fc.constantFrom<HeatmapRangeMonths>(3, 6, 12);
const todayArb = fc.integer({ min: 366, max: 1200 }).map(dateAt);

function toActivity(
  history: ReadonlyArray<{
    offset: number;
    distinctProblems: number;
    completedSubmits: number;
    acceptedSubmits: number;
    attempts: number | undefined;
  }>
): HeatmapActivityDay[] {
  return history.map((entry) => ({
    date: dateAt(entry.offset),
    distinctProblems: entry.distinctProblems,
    completedSubmits: entry.completedSubmits,
    acceptedSubmits: entry.acceptedSubmits,
    ...(entry.attempts === undefined ? {} : { attempts: entry.attempts })
  }));
}

function allDays(
  weeks: ReturnType<typeof buildContributionHeatmap>['weeks']
): HeatmapDay[] {
  return weeks.flatMap((week) => week.days);
}

describe('candle ledger tooltips and labels', () => {
  // Feature: dashboard-grimoire-v3, Property 13: tooltip and label state exactly the day's counts, and an attempts line only when attempts is set
  it('states each day counts in its tooltip and label, and adds an attempts line only when attempts is set', () => {
    fc.assert(
      fc.property(historyArb, todayArb, rangeArb, (history, today, range) => {
        const view = buildContributionHeatmap(
          toActivity(history),
          today,
          range
        );
        for (const day of allDays(view.weeks)) {
          const lines = tooltipLines(day);
          expect(lines[0]).toBe(day.date);
          expect(lines[1]).toContain(`${day.distinctProblems} distinct`);
          expect(lines[2]).toContain(`${day.acceptedSubmits} accepted`);
          if (day.attempts === null) {
            expect(lines).toHaveLength(3);
            expect(day.ariaLabel).not.toContain('attempt');
          } else {
            expect(lines).toHaveLength(4);
            expect(lines[3]).toContain(`${day.attempts} attempt`);
            expect(day.ariaLabel).toContain(`${day.attempts} attempt`);
          }
        }
      }),
      { numRuns: 100 }
    );
  });
});

describe('candle ledger month label placement', () => {
  // Feature: dashboard-grimoire-v3, Property 15: each month label sits over the week that contains day 1, except a partial first label at column 0
  it('places every month label over the week containing the first of the month, or at column 0 for a partial start', () => {
    fc.assert(
      fc.property(historyArb, todayArb, rangeArb, (history, today, range) => {
        const view = buildContributionHeatmap(
          toActivity(history),
          today,
          range
        );
        for (const label of view.monthLabels) {
          const week = view.weeks[label.column];
          expect(week).toBeDefined();
          if (!week) continue;
          const hasFirst = week.days.some(
            (day) => day.dayOfMonth === 1 && !day.future
          );
          if (label.column === 0) continue;
          expect(hasFirst).toBe(true);
        }
      }),
      { numRuns: 100 }
    );
  });
});
