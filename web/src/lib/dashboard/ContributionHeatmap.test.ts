// Tests for the contribution heatmap component (dashboard-redesign T08, DR-3/DR-7).
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import ContributionHeatmap from './ContributionHeatmap.svelte';

const stats = [
  {
    date: '2026-11-26',
    distinctProblems: 2,
    completedSubmits: 3,
    acceptedSubmits: 1
  }
];

describe('ContributionHeatmap', () => {
  afterEach(() => cleanup());

  // Breaks if range controls or the six-month default are absent.
  it('defaults to six months and exposes three range controls', () => {
    render(ContributionHeatmap, {
      props: { activityStats: stats, today: '2026-11-26' }
    });
    expect(
      screen.getByRole('heading', { name: 'Practice activity' })
    ).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Activity range' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '3 months' })).toBeTruthy();
    expect(
      screen
        .getByRole('button', { name: '6 months' })
        .getAttribute('aria-pressed')
    ).toBe('true');
    expect(screen.getByRole('button', { name: '1 year' })).toBeTruthy();
  });

  function heatmapCells(): HTMLElement[] {
    return screen
      .getAllByRole('button')
      .filter((button) =>
        /^\d{4}-\d{2}-\d{2}/.test(button.getAttribute('aria-label') ?? '')
      );
  }

  // Breaks if a one-year heatmap puts hundreds of tiny cells into the tab order (DR-3/DR-7).
  it('uses one roving tab stop for the heatmap grid', () => {
    render(ContributionHeatmap, {
      props: { activityStats: stats, today: '2026-11-26' }
    });
    const tabStops = heatmapCells().filter((cell) => cell.tabIndex === 0);
    expect(tabStops).toHaveLength(1);
    expect(tabStops[0]?.getAttribute('aria-label')).toContain('2026-11-26');
    expect(heatmapCells().filter((cell) => cell.tabIndex === -1).length).toBe(
      heatmapCells().length - 1
    );
  });

  // Breaks if keyboard users cannot move through the spatial Monday-Sunday contribution grid (DR-3/DR-7).
  it('moves the roving heatmap focus in the visual direction of each arrow key', async () => {
    render(ContributionHeatmap, {
      props: { activityStats: stats, today: '2026-11-26' }
    });
    const cell = (date: string) =>
      screen.getByRole('button', { name: (name) => name.includes(date) });
    const expectFocus = async (date: string) => {
      await waitFor(() => {
        expect(document.activeElement).toBe(cell(date));
        expect(cell(date).tabIndex).toBe(0);
      });
    };

    await fireEvent.keyDown(cell('2026-11-26'), { key: 'ArrowUp' });
    await expectFocus('2026-11-25');
    expect(screen.getByRole('status').textContent).toContain('2026-11-25');

    await fireEvent.keyDown(cell('2026-11-25'), { key: 'ArrowDown' });
    await expectFocus('2026-11-26');

    await fireEvent.keyDown(cell('2026-11-26'), { key: 'ArrowLeft' });
    await expectFocus('2026-11-19');

    await fireEvent.keyDown(cell('2026-11-19'), { key: 'ArrowRight' });
    await expectFocus('2026-11-26');
    expect(cell('2026-11-19').tabIndex).toBe(-1);
  });

  // Breaks if grid edges wrap into another week or weekday instead of stopping at the visual boundary (DR-3/DR-7).
  it('does not wrap keyboard focus beyond heatmap grid boundaries', async () => {
    render(ContributionHeatmap, {
      props: { activityStats: stats, today: '2026-11-26' }
    });
    const cell = (date: string) =>
      screen.getByRole('button', { name: (name) => name.includes(date) });

    await fireEvent.keyDown(cell('2026-11-26'), { key: 'ArrowUp' });
    await fireEvent.keyDown(cell('2026-11-25'), { key: 'ArrowUp' });
    await fireEvent.keyDown(cell('2026-11-24'), { key: 'ArrowUp' });
    await waitFor(() =>
      expect(document.activeElement).toBe(cell('2026-11-23'))
    );
    await fireEvent.keyDown(cell('2026-11-23'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(cell('2026-11-23'));

    await fireEvent.keyDown(cell('2026-11-23'), { key: 'ArrowDown' });
    await fireEvent.keyDown(cell('2026-11-24'), { key: 'ArrowDown' });
    await fireEvent.keyDown(cell('2026-11-25'), { key: 'ArrowDown' });
    await waitFor(() =>
      expect(document.activeElement).toBe(cell('2026-11-26'))
    );
    await fireEvent.keyDown(cell('2026-11-26'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(cell('2026-11-26'));
  });

  // Breaks if the roving tab stop fails to follow pointer or keyboard focus, so re-entering the grid loses the learner's place.
  it('moves the roving tab stop to a day when it receives focus', async () => {
    render(ContributionHeatmap, {
      props: { activityStats: stats, today: '2026-11-26' }
    });
    const previous = screen.getByRole('button', { name: /2026-11-25/ });
    const today = screen.getByRole('button', { name: /2026-11-26/ });
    await fireEvent.focus(previous);
    expect(previous.tabIndex).toBe(0);
    expect(today.tabIndex).toBe(-1);
  });

  // Breaks if decorative focus motion ignores reduced-motion preferences (DR-7).
  it('gates heatmap focus motion behind reduced-motion preferences', () => {
    render(ContributionHeatmap, {
      props: { activityStats: stats, today: '2026-11-26' }
    });
    const day = screen.getByRole('button', { name: /2026-11-26/ });
    expect(day.className).toContain('motion-safe:transition-transform');
    expect(day.className).toContain('motion-safe:focus-visible:scale-125');
  });

  // Breaks if exact practice facts are available only to sighted hover users.
  it('shows exact UTC practice facts when a day receives keyboard focus', async () => {
    render(ContributionHeatmap, {
      props: { activityStats: stats, today: '2026-11-26' }
    });
    const day = screen.getByRole('button', { name: /2026-11-26/ });
    await fireEvent.focus(day);
    const detail = screen.getByRole('status');
    expect(detail.textContent).toContain('2026-11-26');
    expect(detail.textContent).toContain('2 distinct problems');
    expect(detail.textContent).toContain('3 completed submissions');
    expect(detail.textContent).toContain('1 accepted submission');
    expect(detail.textContent).toContain('UTC');
  });

  // Breaks if month labels, intensity legend, UTC note or text equivalent disappear.
  it('renders month labels, a legend, UTC semantics and an active-day text equivalent', () => {
    render(ContributionHeatmap, {
      props: { activityStats: stats, today: '2026-11-26' }
    });
    expect(screen.getByText('Nov')).toBeTruthy();
    expect(screen.getByText('Less')).toBeTruthy();
    expect(screen.getByText('More')).toBeTruthy();
    expect(screen.getByText(/Dates use UTC/)).toBeTruthy();
    expect(screen.getByText(/2026-11-26: 2 distinct problems/)).toBeTruthy();
  });

  // Breaks if keyboard focus escapes to a matching cell in another heatmap instance on the same page.
  it('keeps keyboard navigation inside its own heatmap instance', async () => {
    const first = render(ContributionHeatmap, {
      props: { activityStats: [], today: '2026-11-23' }
    });
    const second = render(ContributionHeatmap, {
      props: { activityStats: [], today: '2026-11-23' }
    });
    const start = within(second.container).getByRole('button', {
      name: /2026-11-23/
    });
    start.focus();
    await fireEvent.keyDown(start, { key: 'ArrowDown' });

    await waitFor(() => {
      expect(second.container.contains(document.activeElement)).toBe(true);
    });
    expect(first.container.contains(document.activeElement)).toBe(false);
    expect(document.activeElement?.getAttribute('data-heatmap-date')).not.toBe(
      '2026-11-23'
    );
  });

  // Breaks if inactive state-bearing cells or legend swatches fall below the measured 3:1 non-text contrast floor.
  it('uses full-strength minimum-contrast borders for inactive cells and the matching legend swatch', () => {
    const { container } = render(ContributionHeatmap, {
      props: { activityStats: [], today: '2026-11-26' }
    });
    const inactive = screen.getByRole('button', { name: /2026-11-25/ });
    expect(inactive.className).toContain('border-text-subtle');
    expect(inactive.className).not.toContain('border-border-strong/70');
    const legend = screen.getByRole('group', {
      name: 'Activity intensity legend'
    });
    const swatch = legend.querySelector('span[aria-hidden="true"]');
    expect(swatch?.className).toContain('border-text-subtle');
    expect(swatch?.className).not.toContain('border-border-strong/70');
    expect(container.textContent).toContain('Less');
  });

  // Breaks if one-problem activity falls back to the decorative deep moss fill that lacks 3:1 UI contrast.
  it('uses the documented minimum-contrast moss fill for one-problem activity', () => {
    render(ContributionHeatmap, {
      props: {
        activityStats: [
          {
            date: '2026-11-25',
            distinctProblems: 1,
            completedSubmits: 1,
            acceptedSubmits: 0
          }
        ],
        today: '2026-11-26'
      }
    });
    const day = screen.getByRole('button', { name: /2026-11-25/ });
    expect(day.className).toContain('bg-accent-moss-muted');
    expect(day.className).not.toContain('bg-accent-moss-deep');
  });

  // Breaks if the detail line treats Monday-alignment padding as selected-range activity.
  it('explains when a focused day is outside the selected range', async () => {
    render(ContributionHeatmap, {
      props: { activityStats: [], today: '2026-11-26' }
    });
    await fireEvent.focus(screen.getByRole('button', { name: /2026-05-25/ }));
    expect(screen.getByRole('status').textContent).toContain(
      'Outside the selected range'
    );
  });

  // Breaks if active Monday-alignment padding is painted as in-range contribution intensity.
  it('visually separates aligned padding from the selected range', () => {
    render(ContributionHeatmap, {
      props: {
        activityStats: [
          {
            date: '2026-05-25',
            distinctProblems: 1,
            completedSubmits: 1,
            acceptedSubmits: 1
          }
        ],
        today: '2026-11-26'
      }
    });
    const padding = screen.getByRole('button', { name: /2026-05-25/ });
    expect(padding.className).toContain('heatmap-outside-range');
    expect(padding.className).not.toContain('bg-accent-moss-muted');
  });

  // Breaks if the small heatmap cells are the only way to inspect exact daily facts.
  it('provides a visible expandable textual equivalent for daily activity', () => {
    render(ContributionHeatmap, {
      props: { activityStats: stats, today: '2026-11-26' }
    });
    const summary = screen
      .getByText('Daily activity details')
      .closest('summary');
    expect(summary).not.toBeNull();
    expect(summary?.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    const item = screen.getByText(/2026-11-26: 2 distinct problems/);
    expect(item.closest('details')).not.toBeNull();
    expect(item.closest('ul')?.className).not.toContain('sr-only');
  });

  // Breaks if the accessible equivalent omits inactive days, leaving tiny pointer targets without an equivalent large-target representation.
  it('includes inactive in-range days in the complete textual equivalent without listing future days', () => {
    render(ContributionHeatmap, {
      props: { activityStats: [], today: '2026-11-26' }
    });
    const inactive = screen.getByText(/2026-11-25: no completed practice/);
    expect(inactive.closest('details')).not.toBeNull();
    expect(screen.queryByText(/2026-11-27:/)).toBeNull();
    expect(screen.queryByText(/2026-05-25:/)).toBeNull();
  });

  // Breaks if switching range does not rerender the selected state or use the correct range summary.
  it('changes the range when the one-year control is activated', async () => {
    render(ContributionHeatmap, {
      props: { activityStats: stats, today: '2026-11-26' }
    });
    await fireEvent.click(screen.getByRole('button', { name: '1 year' }));
    expect(
      screen
        .getByRole('button', { name: '1 year' })
        .getAttribute('aria-pressed')
    ).toBe('true');
    expect(screen.getByText(/selected 12-month range/)).toBeTruthy();
  });
});
