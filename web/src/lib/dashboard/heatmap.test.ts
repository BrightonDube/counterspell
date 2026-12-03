// Tests for the contribution heatmap model (dashboard-redesign T02, DR-3).
import { describe, expect, it } from 'vitest';
import { buildContributionHeatmap } from './heatmap';

const activity = [
  {
    date: '2026-11-26',
    distinctProblems: 2,
    completedSubmits: 3,
    acceptedSubmits: 1
  }
];

describe('buildContributionHeatmap', () => {
  // Breaks if UTC months are not Monday-aligned, so the heatmap would not match a contribution graph.
  it('aligns a six-month UTC range to whole Monday-start weeks ending after today', () => {
    const view = buildContributionHeatmap([], '2026-11-26', 6);
    expect(view.weeks).toHaveLength(27);
    expect(view.weeks[0]?.days[0]?.date).toBe('2026-05-25');
    expect(view.weeks.at(-1)?.days[6]?.date).toBe('2026-11-29');
    expect(view.weeks[0]?.days.map((day) => day.weekday)).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun'
    ]);
  });

  // Breaks if repeated Run executions are used as intensity instead of distinct problems.
  it('uses distinct problems for intensity and preserves factual submit counts', () => {
    const view = buildContributionHeatmap(activity, '2026-11-26', 6);
    const today = view.weeks
      .flatMap((week) => week.days)
      .find((day) => day.today);
    expect(today).toMatchObject({
      date: '2026-11-26',
      active: true,
      intensity: 2,
      distinctProblems: 2,
      completedSubmits: 3,
      acceptedSubmits: 1,
      future: false
    });
    expect(today?.ariaLabel).toContain('2 distinct problems');
    expect(today?.ariaLabel).toContain('3 completed submissions');
    expect(today?.ariaLabel).toContain('1 accepted submission');
  });

  // Breaks if inactive, today, and future dates become visually or textually indistinguishable.
  it('marks inactive, today, and future days distinctly', () => {
    const view = buildContributionHeatmap([], '2026-11-26', 3);
    const days = view.weeks.flatMap((week) => week.days);
    const inactive = days.find((day) => day.date === '2026-11-25');
    const today = days.find((day) => day.date === '2026-11-26');
    const future = days.find((day) => day.date === '2026-11-27');
    expect(inactive).toMatchObject({
      active: false,
      today: false,
      future: false,
      intensity: 0
    });
    expect(today).toMatchObject({ active: false, today: true, future: false });
    expect(future).toMatchObject({ active: false, today: false, future: true });
    expect(future?.ariaLabel).toContain('future date');
  });

  // Breaks if Monday-alignment padding before the exact range start is counted as in-range practice.
  it('does not count aligned padding before the selected range start', () => {
    const view = buildContributionHeatmap(
      [
        {
          date: '2026-05-25',
          distinctProblems: 1,
          completedSubmits: 1,
          acceptedSubmits: 1
        }
      ],
      '2026-11-26',
      6
    );
    expect(view.weeks[0]?.days[0]).toMatchObject({
      date: '2026-05-25',
      active: true
    });
    expect(view.activeDayCount).toBe(0);
    expect(view.summary).toContain('0 active days');
  });

  // Breaks if month labels drift or omit months at week boundaries.
  it('emits month labels on the columns where each UTC month first appears', () => {
    const view = buildContributionHeatmap([], '2026-11-26', 6);
    expect(view.monthLabels.map((label) => label.text)).toEqual([
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov'
    ]);
    expect(view.monthLabels[0]?.column).toBe(1);
  });

  // Breaks if visible Monday-alignment padding is presented as part of the selected range.
  it('marks aligned padding outside the exact selected range', () => {
    const view = buildContributionHeatmap([], '2026-11-26', 6);
    const days = view.weeks.flatMap((week) => week.days);
    const padding = days.find((day) => day.date === '2026-05-25');
    expect(padding).toMatchObject({ inSelectedRange: false });
    expect(padding?.ariaLabel).toContain('outside the selected range');
    expect(days.find((day) => day.date === '2026-05-26')).toMatchObject({
      inSelectedRange: true
    });
    expect(days.find((day) => day.date === '2026-11-26')).toMatchObject({
      inSelectedRange: true
    });
  });

  // Breaks if a partial first-month label collides with the first full-month label.
  it('suppresses a partial first-month label when the next month starts too close', () => {
    const view = buildContributionHeatmap([], '2026-11-26', 6);
    expect(view.monthLabels[0]).toMatchObject({ text: 'Jun', column: 1 });
    expect(view.monthLabels.map((label) => label.text)).not.toContain('May');
  });

  // Breaks if range controls silently render the wrong number of months or shift a leap boundary.
  it('supports three-month and one-year ranges across leap years without local-time drift', () => {
    const three = buildContributionHeatmap([], '2024-03-31', 3);
    expect(three.weeks[0]?.days[0]?.date).toBe('2023-12-25');
    const year = buildContributionHeatmap([], '2024-02-29', 12);
    expect(
      year.weeks
        .flatMap((week) => week.days)
        .some((day) => day.date === '2024-02-29')
    ).toBe(true);
    expect(
      year.weeks
        .flatMap((week) => week.days)
        .some((day) => day.date === '2023-02-29')
    ).toBe(false);
  });

  // Breaks if the one-year heatmap exposes a leap-edge day the bounded backend cannot truthfully provide (DR-3/DR-4).
  it('aligns the one-year range with the 366-date trailing activity window', () => {
    const view = buildContributionHeatmap([], '2024-02-29', 12);
    const days = view.weeks.flatMap((week) => week.days);
    expect(days.find((day) => day.date === '2023-02-28')).toMatchObject({
      inSelectedRange: false
    });
    expect(days.find((day) => day.date === '2023-03-01')).toMatchObject({
      inSelectedRange: true
    });
  });

  // Breaks if malformed or duplicate server dates are merged silently into fabricated intensity.
  it('rejects malformed and duplicate activity dates', () => {
    expect(() =>
      buildContributionHeatmap(
        [{ ...activity[0], date: '2026-02-30' }],
        '2026-11-26',
        6
      )
    ).toThrow('invalid activity date');
    expect(() =>
      buildContributionHeatmap([activity[0], activity[0]], '2026-11-26', 6)
    ).toThrow('duplicate activity date');
  });
});

// dashboard-grimoire-v3 T35: attempts, tooltip lines and the active-day list (Requirements 12.3, 12.7, 12.9, 12.11).
import { activeDayList, tooltipLines } from './heatmap';

describe('heatmap attempts, tooltip lines and active day list', () => {
  // Breaks if an absent attempts count is reported as zero, which would show a false "0 attempts" line.
  it('keeps attempts null when the server did not send the count', () => {
    const view = buildContributionHeatmap(
      [
        {
          date: '2026-12-01',
          distinctProblems: 1,
          completedSubmits: 1,
          acceptedSubmits: 0
        }
      ],
      '2026-12-02',
      3
    );
    const day = view.weeks
      .flatMap((week) => week.days)
      .find((item) => item.date === '2026-12-01');
    expect(day?.attempts).toBeNull();
  });

  // Breaks if the tooltip omits the date or uses the wrong singular and plural forms.
  it('builds tooltip lines with singular and plural forms and no attempts line when attempts is absent', () => {
    const view = buildContributionHeatmap(
      [
        {
          date: '2026-12-01',
          distinctProblems: 1,
          completedSubmits: 1,
          acceptedSubmits: 1
        }
      ],
      '2026-12-02',
      3
    );
    const day = view.weeks
      .flatMap((week) => week.days)
      .find((item) => item.date === '2026-12-01');
    if (!day) throw new Error('missing day');
    expect(tooltipLines(day)).toEqual([
      '2026-12-01',
      '1 distinct problem',
      '1 accepted solution'
    ]);
  });

  // Breaks if the attempts line is missing when the server sent a count, or uses the wrong plural.
  it('adds an attempts line with the plural form when attempts is set', () => {
    const view = buildContributionHeatmap(
      [
        {
          date: '2026-12-01',
          distinctProblems: 2,
          completedSubmits: 3,
          acceptedSubmits: 2,
          attempts: 4
        }
      ],
      '2026-12-02',
      3
    );
    const day = view.weeks
      .flatMap((week) => week.days)
      .find((item) => item.date === '2026-12-01');
    if (!day) throw new Error('missing day');
    expect(tooltipLines(day)).toEqual([
      '2026-12-01',
      '2 distinct problems',
      '2 accepted solutions',
      '4 attempts'
    ]);
    expect(day.ariaLabel).toContain('4 attempts');
  });

  // Breaks if future or out-of-range days appear in the list, or if the list is not newest first.
  it('lists active in-range non-future days newest first', () => {
    const view = buildContributionHeatmap(
      [
        {
          date: '2026-11-20',
          distinctProblems: 1,
          completedSubmits: 1,
          acceptedSubmits: 1
        },
        {
          date: '2026-12-01',
          distinctProblems: 2,
          completedSubmits: 2,
          acceptedSubmits: 1
        },
        {
          date: '2026-12-09',
          distinctProblems: 1,
          completedSubmits: 1,
          acceptedSubmits: 1
        }
      ],
      '2026-12-02',
      3
    );
    expect(activeDayList(view).map((day) => day.date)).toEqual([
      '2026-12-01',
      '2026-11-20'
    ]);
  });
});
