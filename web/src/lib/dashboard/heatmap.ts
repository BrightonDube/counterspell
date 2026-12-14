// Pure view model for the dashboard contribution heatmap (dashboard-redesign T02, DR-3).
// All date arithmetic is UTC so browser time zones cannot shift an activity day.

export type HeatmapRangeMonths = 3 | 6 | 12;

export interface HeatmapActivityDay {
  date: string;
  distinctProblems: number;
  completedSubmits: number;
  acceptedSubmits: number;
  /** Run and Submit rows for the day, or absent or `null` when the server does not send the count. */
  attempts?: number | null;
}

export interface HeatmapDay {
  date: string;
  dayOfMonth: number;
  weekday: string;
  active: boolean;
  intensity: 0 | 1 | 2 | 3 | 4;
  distinctProblems: number;
  completedSubmits: number;
  acceptedSubmits: number;
  /** Run and Submit rows for the day, or `null` when the server does not send the count. */
  attempts: number | null;
  today: boolean;
  future: boolean;
  inSelectedRange: boolean;
  ariaLabel: string;
}

export interface HeatmapWeek {
  startDate: string;
  days: HeatmapDay[];
}

export interface HeatmapMonthLabel {
  text: string;
  column: number;
}

export interface ContributionHeatmapView {
  weeks: HeatmapWeek[];
  monthLabels: HeatmapMonthLabel[];
  activeDayCount: number;
  summary: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function buildContributionHeatmap(
  activityDays: readonly HeatmapActivityDay[],
  today: string,
  rangeMonths: HeatmapRangeMonths
): ContributionHeatmapView {
  if (![3, 6, 12].includes(rangeMonths)) {
    throw new Error('unsupported heatmap range');
  }
  assertRealDate(today, 'invalid today date');
  const byDate = new Map<string, HeatmapActivityDay>();
  for (const day of activityDays) {
    assertRealDate(day.date, 'invalid activity date');
    if (byDate.has(day.date)) throw new Error('duplicate activity date');
    byDate.set(day.date, day);
  }

  const todayNumber = dayNumber(today);
  const rangeStart =
    rangeMonths === 12
      ? formatDay(todayNumber - 365)
      : subtractUtcMonths(today, rangeMonths);
  const rangeStartNumber = dayNumber(rangeStart);
  const alignedStart = alignToMonday(rangeStartNumber);
  const alignedEnd = alignToSunday(todayNumber);
  const weeks: HeatmapWeek[] = [];
  const monthLabelCandidates: (HeatmapMonthLabel & {
    key: string;
    partial: boolean;
  })[] = [];
  let activeDayCount = 0;

  for (
    let start = alignedStart, column = 0;
    start <= alignedEnd;
    start += 7, column += 1
  ) {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = formatDay(start + index);
      const activity = byDate.get(date);
      const distinctProblems = activity?.distinctProblems ?? 0;
      const completedSubmits = activity?.completedSubmits ?? 0;
      const acceptedSubmits = activity?.acceptedSubmits ?? 0;
      const attempts = activity?.attempts ?? null;
      const future = start + index > todayNumber;
      const isToday = date === today;
      const inSelectedRange = start + index >= rangeStartNumber;
      const active = !future && distinctProblems > 0;
      if (active && inSelectedRange) activeDayCount += 1;
      return {
        date,
        dayOfMonth: Number(date.slice(8, 10)),
        weekday: WEEKDAYS[index],
        active,
        intensity: intensityFor(distinctProblems, future),
        distinctProblems,
        completedSubmits,
        acceptedSubmits,
        attempts,
        today: isToday,
        future,
        inSelectedRange,
        ariaLabel:
          labelFor(
            date,
            distinctProblems,
            completedSubmits,
            acceptedSubmits,
            isToday,
            future,
            inSelectedRange
          ) +
          (attempts === null
            ? ''
            : `, ${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}`)
      } satisfies HeatmapDay;
    });
    weeks.push({ startDate: days[0]?.date ?? formatDay(start), days });

    const firstOfMonth = days.find(
      (day) => day.dayOfMonth === 1 && !day.future
    );
    const initialVisibleDay = days.find(
      (day) => dayNumber(day.date) >= rangeStartNumber
    );
    const labelDate =
      firstOfMonth?.date ??
      (column === 0 ? initialVisibleDay?.date : undefined);
    if (labelDate) {
      const monthIndex = Number(labelDate.slice(5, 7)) - 1;
      monthLabelCandidates.push({
        text: MONTHS[monthIndex],
        column,
        key: labelDate.slice(0, 7),
        partial: Number(labelDate.slice(8, 10)) !== 1
      });
    }
  }

  const dedupedLabels = monthLabelCandidates.filter(
    (label, index) =>
      index === 0 || label.key !== monthLabelCandidates[index - 1]?.key
  );
  const visibleLabels = dedupedLabels.filter(
    (label, index) =>
      !(
        index === 0 &&
        label.partial &&
        dedupedLabels[1] &&
        dedupedLabels[1].column - label.column < 3
      )
  );
  return {
    weeks,
    monthLabels: visibleLabels.map(({ text, column }) => ({ text, column })),
    activeDayCount,
    summary: `${activeDayCount} active ${activeDayCount === 1 ? 'day' : 'days'} in the selected ${rangeMonths}-month range. Dates use UTC.`
  };
}

function intensityFor(
  distinctProblems: number,
  future: boolean
): 0 | 1 | 2 | 3 | 4 {
  if (future || distinctProblems <= 0) return 0;
  if (distinctProblems === 1) return 1;
  if (distinctProblems === 2) return 2;
  if (distinctProblems === 3) return 3;
  return 4;
}

function labelFor(
  date: string,
  distinctProblems: number,
  completedSubmits: number,
  acceptedSubmits: number,
  today: boolean,
  future: boolean,
  inSelectedRange: boolean
): string {
  if (future) return `${date}, future date, no practice recorded`;
  const base = activeText(distinctProblems, completedSubmits, acceptedSubmits);
  return `${date}, ${base}${today ? ', today' : ''}${inSelectedRange ? '' : ', outside the selected range'}`;
}

function activeText(
  distinctProblems: number,
  completedSubmits: number,
  acceptedSubmits: number
): string {
  if (distinctProblems === 0) return 'no completed practice';
  return `${distinctProblems} distinct ${distinctProblems === 1 ? 'problem' : 'problems'}, ${completedSubmits} completed ${completedSubmits === 1 ? 'submission' : 'submissions'}, ${acceptedSubmits} accepted ${acceptedSubmits === 1 ? 'submission' : 'submissions'}`;
}

/**
 * The tooltip text for one day, one line per fact. The attempts line appears only when the server sent the count.
 * The same facts feed the accessible label, so a sighted tooltip and a screen reader say the same thing.
 */
export function tooltipLines(day: HeatmapDay): string[] {
  const lines = [
    day.date,
    `${day.distinctProblems} distinct ${day.distinctProblems === 1 ? 'problem' : 'problems'}`,
    `${day.acceptedSubmits} accepted ${day.acceptedSubmits === 1 ? 'solution' : 'solutions'}`
  ];
  if (day.attempts !== null) {
    lines.push(
      `${day.attempts} ${day.attempts === 1 ? 'attempt' : 'attempts'}`
    );
  }
  return lines;
}

/** The active days inside the selected range, newest first. Future days are never listed. */
export function activeDayList(view: ContributionHeatmapView): HeatmapDay[] {
  return view.weeks
    .flatMap((week) => week.days)
    .filter((day) => day.active && day.inSelectedRange && !day.future)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function subtractUtcMonths(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const targetMonthIndex = month - 1 - months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalisedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const clampedDay = Math.min(day, daysInUtcMonth(targetYear, normalisedMonth));
  return formatDay(
    Math.floor(Date.UTC(targetYear, normalisedMonth, clampedDay) / DAY_MS)
  );
}

function daysInUtcMonth(year: number, zeroBasedMonth: number): number {
  return new Date(Date.UTC(year, zeroBasedMonth + 1, 0)).getUTCDate();
}

function alignToMonday(day: number): number {
  const mondayBasedWeekday = (new Date(day * DAY_MS).getUTCDay() + 6) % 7;
  return day - mondayBasedWeekday;
}

function alignToSunday(day: number): number {
  const mondayBasedWeekday = (new Date(day * DAY_MS).getUTCDay() + 6) % 7;
  return day + (6 - mondayBasedWeekday);
}

function dayNumber(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
}

function formatDay(day: number): string {
  const value = new Date(day * DAY_MS);
  const year = value.getUTCFullYear().toString().padStart(4, '0');
  const month = (value.getUTCMonth() + 1).toString().padStart(2, '0');
  const date = value.getUTCDate().toString().padStart(2, '0');
  return `${year}-${month}-${date}`;
}

function assertRealDate(date: string, message: string): void {
  if (!DATE.test(date)) throw new Error(message);
  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error(message);
  }
}
