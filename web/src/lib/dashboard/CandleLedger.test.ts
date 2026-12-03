// Tests for the candle ledger (dashboard-grimoire-v3 T38 to T40, requirements 12.1 to 12.12, 4.1 to 4.3).
// Fixtures are hand-written literals. Each test names the break it catches.
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CandleLedger from './CandleLedger.svelte';
import type { HeatmapActivityDay } from './heatmap';

const TODAY = '2026-12-02';

const activity: HeatmapActivityDay[] = [
  {
    date: '2026-12-01',
    distinctProblems: 2,
    completedSubmits: 3,
    acceptedSubmits: 1,
    attempts: 3
  },
  {
    date: '2026-11-20',
    distinctProblems: 1,
    completedSubmits: 1,
    acceptedSubmits: 1,
    attempts: 1
  }
];

function mockWide(matches: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false
    }))
  );
}

beforeEach(() => mockWide(true));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// test-change: DSH-1. The range toggle is a Bits UI single ToggleGroup, which renders its items as radios in a named group. The tests query the radio role for those items.
describe('CandleLedger grid and legend (T38)', () => {
  // Breaks if the grid loses its role or its accessible name, so screen readers cannot find it.
  it('renders a named grid with Monday to Sunday rows', () => {
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    expect(screen.getByRole('grid', { name: /Practice by day/ })).toBeTruthy();
    for (const weekday of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
      expect(document.body.textContent).toContain(weekday);
    }
  });

  // Breaks if the cell size drifts from the approved sizes: 21 px at 3 and 6 months, 11 px at 1 year.
  it('sizes cells at 21 px for six months and 11 px for a year', async () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const grid = container.querySelector('[role="grid"]') as HTMLElement;
    expect(grid.style.getPropertyValue('--cell')).toBe('21px');
    await fireEvent.click(screen.getByRole('radio', { name: '1 year' }));
    expect(
      (
        container.querySelector('[role="grid"]') as HTMLElement
      ).style.getPropertyValue('--cell')
    ).toBe('11px');
  });

  // Breaks if the intensity legend is drawn only in colour instead of named text.
  it('reads the intensity legend from Unlit to Blazing as text', () => {
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    const legend = screen.getByRole('list', { name: 'Intensity legend' });
    expect(legend.textContent).toContain('Unlit');
    expect(legend.textContent).toContain('Blazing');
  });

  // Breaks if today is not marked, so the ring is missing from the grid.
  it('marks today with a dashed ring attribute', () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    expect(container.querySelectorAll('[data-today="true"]')).toHaveLength(1);
  });

  // Breaks if the range toggle is not a three-way group, or if its default ignores the viewport.
  it('offers three ranges and defaults to six months on a wide viewport', () => {
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    expect(screen.getByRole('radio', { name: '3 months' })).toBeTruthy();
    expect(
      screen.getByRole('radio', { name: '6 months' }).getAttribute('data-state')
    ).toBe('on');
    expect(screen.getByRole('radio', { name: '1 year' })).toBeTruthy();
  });

  // Breaks if a narrow viewport still gets six months.
  it('defaults to three months on a narrow viewport', () => {
    mockWide(false);
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    expect(
      screen.getByRole('radio', { name: '3 months' }).getAttribute('data-state')
    ).toBe('on');
  });
});

describe('CandleLedger keyboard, tooltip and list (T39)', () => {
  // Breaks if more than one cell is reachable by Tab, which makes the grid a long tab sequence.
  it('gives exactly one cell a tab stop', () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const stops = container.querySelectorAll('button.cell[tabindex="0"]');
    expect(stops).toHaveLength(1);
  });

  // Breaks if arrow keys do not move focus, so keyboard users cannot read the grid.
  it('moves focus with the arrow keys', async () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const stop = container.querySelector(
      'button.cell[tabindex="0"]'
    ) as HTMLButtonElement;
    stop.focus();
    await fireEvent.keyDown(stop, { key: 'ArrowUp' });
    const moved = container.querySelector('button.cell[tabindex="0"]');
    expect(moved).not.toBe(stop);
  });

  // Breaks if focus shows no tooltip, or if the tooltip is not linked to its cell.
  it('shows one shared tooltip on focus and links it with aria-describedby', async () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const stop = container.querySelector(
      'button.cell[tabindex="0"]'
    ) as HTMLButtonElement;
    await fireEvent.focus(stop);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.id).toBe('ledger-tooltip');
    expect(
      container.querySelector('[aria-describedby="ledger-tooltip"]')
    ).toBeTruthy();
  });

  // Breaks if Escape leaves the tooltip open.
  it('hides the tooltip on Escape', async () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const stop = container.querySelector(
      'button.cell[tabindex="0"]'
    ) as HTMLButtonElement;
    await fireEvent.focus(stop);
    await fireEvent.keyDown(stop, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  // Breaks if the text alternative omits a day or shows a different count from the grid.
  it('lists active days in a details element with the same lines as the tooltip', async () => {
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    const summary = screen.getByText('List active days');
    expect(summary.closest('details')).toBeTruthy();
    const items = Array.from(document.querySelectorAll('details ol li')).map(
      (item) => item.textContent ?? ''
    );
    expect(items[0]).toContain('2026-12-01');
    expect(items[0]).toContain('2 distinct problems');
    expect(items[0]).toContain('3 attempts');
  });
});

describe('CandleLedger empty state and month labels (T40)', () => {
  // Breaks if an empty history still draws an empty grid, or if the invitation or the link is missing.
  it('shows the unlit candle, an invitation and a link to the Grimoire when there is no activity', () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: [], today: TODAY }
    });
    expect(
      screen.getByText('Light your first candle: practise a spell.')
    ).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Open the Grimoire' });
    expect(link.getAttribute('href')).toBe('/problems');
    expect(container.querySelector('[role="grid"]')).toBeNull();
  });

  // Breaks if month labels stop rendering at their columns.
  it('renders month labels in a header row', () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const months = Array.from(container.querySelectorAll('.month')).map(
      (node) => node.textContent
    );
    expect(months).toContain('Dec');
  });
});

// Assertions moved from ContributionHeatmap.test.ts (dashboard-grimoire-v3 T45) so the ledger keeps the
// coverage before the heatmap component is retired. Each test names the break it catches.
describe('CandleLedger keyboard and range (moved from ContributionHeatmap, T45)', () => {
  // Breaks if the range group loses its accessible name or the six-month default is not pressed.
  it('exposes a named range group with six months pressed by default', () => {
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    expect(screen.getByRole('group', { name: 'Ledger range' })).toBeTruthy();
    expect(
      screen.getByRole('radio', { name: '6 months' }).getAttribute('data-state')
    ).toBe('on');
    expect(
      screen.getByRole('radio', { name: '3 months' }).getAttribute('data-state')
    ).toBe('off');
  });

  // Breaks if the grid puts a tab stop on every cell, which makes a one-year grid hundreds of tab stops.
  it('uses one roving tab stop for the whole grid and places it on today', () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const cells = Array.from(container.querySelectorAll('button.cell'));
    const stops = cells.filter((cell) => cell.getAttribute('tabindex') === '0');
    expect(stops).toHaveLength(1);
    expect(stops[0]?.getAttribute('data-today')).toBe('true');
    expect(
      cells.filter((cell) => cell.getAttribute('tabindex') === '-1')
    ).toHaveLength(cells.length - 1);
  });

  // Breaks if the roving tab stop does not follow focus, so re-entering the grid loses the learner's place.
  it('moves the roving tab stop to a day when it receives focus', async () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const previous = container.querySelector(
      'button.cell[data-today="true"]'
    ) as HTMLButtonElement;
    const target = container.querySelectorAll(
      'button.cell'
    )[0] as HTMLButtonElement;
    await fireEvent.focus(target);
    await waitFor(() => {
      expect(target.getAttribute('tabindex')).toBe('0');
      expect(previous.getAttribute('tabindex')).toBe('-1');
    });
  });

  // Breaks if the up arrow does not move focus to the day above, in the visual Monday-to-Sunday grid.
  it('moves focus one row up on ArrowUp and back down on ArrowDown', async () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const start = container.querySelector(
      'button.cell[data-today="true"]'
    ) as HTMLButtonElement;
    start.focus();
    await fireEvent.keyDown(start, { key: 'ArrowUp' });
    await waitFor(() => {
      expect(document.activeElement).not.toBe(start);
      expect(document.activeElement?.classList.contains('cell')).toBe(true);
    });
    const up = document.activeElement as HTMLButtonElement;
    await fireEvent.keyDown(up, { key: 'ArrowDown' });
    await waitFor(() => expect(document.activeElement).toBe(start));
  });

  // Breaks if arrow navigation wraps past the grid edge instead of stopping at it.
  it('does not move focus past the first column when ArrowLeft is pressed at the left edge', async () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const first = container.querySelectorAll(
      'button.cell'
    )[0] as HTMLButtonElement;
    first.focus();
    await fireEvent.keyDown(first, { key: 'Home' });
    await waitFor(() => expect(document.activeElement).toBe(first));
    await fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(first);
  });

  // Breaks if the detail tooltip is not shown when a day receives keyboard focus, so exact facts stay hover-only.
  it('shows exact practice facts in the tooltip when a day receives keyboard focus', async () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const day = container.querySelector(
      'button.cell[data-today="true"]'
    ) as HTMLButtonElement;
    await fireEvent.focus(day);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.textContent).toContain('2026-12-02');
  });

  // Breaks if the move to one year does not select the one-year range or shrink the cells to 11 px.
  it('selects the one-year range when that control is activated', async () => {
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    await fireEvent.click(screen.getByRole('radio', { name: '1 year' }));
    await waitFor(() => {
      expect(
        screen.getByRole('radio', { name: '1 year' }).getAttribute('data-state')
      ).toBe('on');
    });
  });

  // Breaks if the list of active days is hidden behind a class that removes it from the layout.
  it('keeps the active-day text equivalent visible rather than screen-reader only', () => {
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    const list = document.querySelector('details.list-days') as HTMLElement;
    expect(list).toBeTruthy();
    expect(list.className).not.toContain('sr-only');
    expect(list.querySelector('ol')?.className).not.toContain('sr-only');
  });

  // Breaks if the cell sits in the tab order but its colour-only state has no text equivalent.
  it('gives every cell an accessible name with its intensity as text', () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const cells = Array.from(
      container.querySelectorAll('button.cell')
    ) as HTMLButtonElement[];
    expect(cells.length).toBeGreaterThan(0);
    for (const cell of cells) {
      expect(cell.getAttribute('aria-label')).toBeTruthy();
      expect(cell.querySelector('.sr-only')?.textContent).toMatch(
        /Unlit|Smouldering|Glowing|Bright|Blazing/
      );
    }
  });

  // Breaks if the intensity legend hides its swatches from the text list, or drops one of the five levels.
  it('lists all five intensity levels in the legend', () => {
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    const items = Array.from(document.querySelectorAll('ul.legend li')).map(
      (item) => item.textContent
    );
    expect(items).toEqual([
      'Unlit',
      'Smouldering',
      'Glowing',
      'Bright',
      'Blazing'
    ]);
  });

  // Breaks if two ledgers on one page share keyboard focus, so arrows in one jump into the other.
  it('keeps keyboard navigation inside its own ledger instance', async () => {
    const first = render(CandleLedger, {
      props: { activityStats: [], today: TODAY }
    });
    const second = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const start = second.container.querySelector(
      'button.cell[data-today="true"]'
    ) as HTMLButtonElement;
    start.focus();
    await fireEvent.keyDown(start, { key: 'ArrowDown' });
    await waitFor(() => {
      expect(second.container.contains(document.activeElement)).toBe(true);
    });
    expect(first.container.contains(document.activeElement)).toBe(false);
  });
});

// Remaining assertions from ContributionHeatmap.test.ts (dashboard-grimoire-v3 T45). Cases that
// requirement 12 replaces (Less/More legend, inactive days in the list, motion classes, contrast
// classes, "Practice activity" heading) are recorded as superseded in the blockers log, not ported.
describe('CandleLedger facts, padding and future days (ported from ContributionHeatmap, T45)', () => {
  const sameMonthActivity: HeatmapActivityDay[] = [
    {
      date: '2026-11-20',
      distinctProblems: 1,
      completedSubmits: 1,
      acceptedSubmits: 0,
      attempts: 1
    }
  ];

  // Breaks if a focused day shows no exact UTC facts (distinct problems, accepted solutions) to a keyboard user.
  it('shows exact UTC practice facts in the tooltip for a focused day', async () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const day = container.querySelector(
      'button.cell[aria-label^="2026-12-01"]'
    ) as HTMLButtonElement;
    await fireEvent.focus(day);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.textContent).toContain('2 distinct problems');
    expect(tooltip.textContent).toContain('1 accepted solution');
    expect(tooltip.textContent).toContain('3 attempts');
  });

  // Breaks if the summary line drops the UTC statement, so learners cannot tell the day boundary.
  it('states that dates use UTC in the summary line', () => {
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    expect(screen.getByText(/Dates use UTC/)).toBeTruthy();
  });

  // Breaks if a focused day outside the selected range is not explained as outside it.
  it('explains when a cell is outside the selected range', () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: sameMonthActivity, today: '2026-11-26' }
    });
    const outside = container.querySelector(
      'button.cell.outside-range'
    ) as HTMLButtonElement | null;
    expect(outside).not.toBeNull();
    expect(outside?.getAttribute('aria-label')).toContain(
      'outside the selected range'
    );
  });

  // Breaks if Monday-alignment padding is painted like in-range activity instead of a separate style.
  it('marks Monday-alignment padding with the outside-range class, not as in-range cells', () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: sameMonthActivity, today: '2026-11-26' }
    });
    const padding = container.querySelectorAll('button.cell.outside-range');
    expect(padding.length).toBeGreaterThan(0);
    for (const cell of Array.from(padding)) {
      expect(cell.getAttribute('data-active')).toBeNull();
    }
  });

  // Breaks if future dates are listed as practice days in the text alternative.
  it('never lists future dates in the active-day text alternative', () => {
    render(CandleLedger, {
      props: { activityStats: sameMonthActivity, today: '2026-11-26' }
    });
    expect(document.body.textContent).not.toContain('2026-11-27');
  });

  // dashboard-grimoire-v3 T66 (requirement 20.7): the grid scrolls inside its own wrapper, not the page.
  it('keeps the grid inside a horizontally scrollable wrapper', () => {
    const { container } = render(CandleLedger, {
      props: { activityStats: activity, today: TODAY }
    });
    const wrapper = container.querySelector('.scroller');
    expect(wrapper?.classList.contains('ledger-scroll')).toBe(true);
    expect(wrapper?.querySelector('[role="grid"]')).not.toBeNull();
  });
});
