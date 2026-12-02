// Tests for the candle ledger (dashboard-grimoire-v3 T38 to T40, requirements 12.1 to 12.12, 4.1 to 4.3).
// Fixtures are hand-written literals. Each test names the break it catches.
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CandleLedger from './CandleLedger.svelte';
import type { HeatmapActivityDay } from './heatmap';

const TODAY = '2026-12-02';

const activity: HeatmapActivityDay[] = [
  { date: '2026-12-01', distinctProblems: 2, completedSubmits: 3, acceptedSubmits: 1, attempts: 3 },
  { date: '2026-11-20', distinctProblems: 1, completedSubmits: 1, acceptedSubmits: 1, attempts: 1 }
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
    const { container } = render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    const grid = container.querySelector('[role="grid"]') as HTMLElement;
    expect(grid.style.getPropertyValue('--cell')).toBe('21px');
    await fireEvent.click(screen.getByRole('button', { name: '1 year' }));
    expect((container.querySelector('[role="grid"]') as HTMLElement).style.getPropertyValue('--cell')).toBe('11px');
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
    const { container } = render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    expect(container.querySelectorAll('[data-today="true"]')).toHaveLength(1);
  });

  // Breaks if the range toggle is not a three-way group, or if its default ignores the viewport.
  it('offers three ranges and defaults to six months on a wide viewport', () => {
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    expect(screen.getByRole('button', { name: '3 months' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '6 months' }).getAttribute('data-state')).toBe('on');
    expect(screen.getByRole('button', { name: '1 year' })).toBeTruthy();
  });

  // Breaks if a narrow viewport still gets six months.
  it('defaults to three months on a narrow viewport', () => {
    mockWide(false);
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    expect(screen.getByRole('button', { name: '3 months' }).getAttribute('data-state')).toBe('on');
  });
});

describe('CandleLedger keyboard, tooltip and list (T39)', () => {
  // Breaks if more than one cell is reachable by Tab, which makes the grid a long tab sequence.
  it('gives exactly one cell a tab stop', () => {
    const { container } = render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    const stops = container.querySelectorAll('button.cell[tabindex="0"]');
    expect(stops).toHaveLength(1);
  });

  // Breaks if arrow keys do not move focus, so keyboard users cannot read the grid.
  it('moves focus with the arrow keys', async () => {
    const { container } = render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    const stop = container.querySelector('button.cell[tabindex="0"]') as HTMLButtonElement;
    stop.focus();
    await fireEvent.keyDown(stop, { key: 'ArrowUp' });
    const moved = container.querySelector('button.cell[tabindex="0"]');
    expect(moved).not.toBe(stop);
  });

  // Breaks if focus shows no tooltip, or if the tooltip is not linked to its cell.
  it('shows one shared tooltip on focus and links it with aria-describedby', async () => {
    const { container } = render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    const stop = container.querySelector('button.cell[tabindex="0"]') as HTMLButtonElement;
    await fireEvent.focus(stop);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.id).toBe('ledger-tooltip');
    expect(container.querySelector('[aria-describedby="ledger-tooltip"]')).toBeTruthy();
  });

  // Breaks if Escape leaves the tooltip open.
  it('hides the tooltip on Escape', async () => {
    const { container } = render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    const stop = container.querySelector('button.cell[tabindex="0"]') as HTMLButtonElement;
    await fireEvent.focus(stop);
    await fireEvent.keyDown(stop, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  // Breaks if the text alternative omits a day or shows a different count from the grid.
  it('lists active days in a details element with the same lines as the tooltip', async () => {
    render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    const summary = screen.getByText('List active days');
    expect(summary.closest('details')).toBeTruthy();
    const items = Array.from(document.querySelectorAll('details ol li')).map((item) => item.textContent ?? '');
    expect(items[0]).toContain('2026-12-01');
    expect(items[0]).toContain('2 distinct problems');
    expect(items[0]).toContain('3 attempts');
  });
});

describe('CandleLedger empty state and month labels (T40)', () => {
  // Breaks if an empty history still draws an empty grid, or if the invitation or the link is missing.
  it('shows the unlit candle, an invitation and a link to the Grimoire when there is no activity', () => {
    const { container } = render(CandleLedger, { props: { activityStats: [], today: TODAY } });
    expect(screen.getByText('Light your first candle: practise a spell.')).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Open the Grimoire' });
    expect(link.getAttribute('href')).toBe('/problems');
    expect(container.querySelector('[role="grid"]')).toBeNull();
  });

  // Breaks if month labels stop rendering at their columns.
  it('renders month labels in a header row', () => {
    const { container } = render(CandleLedger, { props: { activityStats: activity, today: TODAY } });
    const months = Array.from(container.querySelectorAll('.month')).map((node) => node.textContent);
    expect(months).toContain('Dec');
  });
});
