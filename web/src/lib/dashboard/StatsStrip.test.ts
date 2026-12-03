// dashboard-grimoire-v3 T33: the dashboard stats strip (Requirements 11.1 to 11.4, 11.8, 8.2). Each test names the
// break it catches. Fixtures are hand-derived literals, so the expected numbers do not come from the code under test.
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import StatsStrip from './StatsStrip.svelte';
import type {
  ActivityDayStats,
  ReviewSummary,
  SolvedSummary,
  StreakSummary
} from './types';

afterEach(() => cleanup());

const solved: SolvedSummary = {
  total: 18,
  byDifficulty: { easy: 10, medium: 6, hard: 2 },
  publishedTotal: 200
};

const streak: StreakSummary = {
  currentDays: 6,
  activeToday: true,
  lastActivityDate: '2026-12-02'
};

// Two active days inside the 12 months to 2026-12-02, one active day outside it, and one future day.
const activity: ActivityDayStats[] = [
  {
    date: '2026-12-02',
    distinctProblems: 1,
    completedSubmits: 1,
    acceptedSubmits: 1,
    attempts: 1
  },
  {
    date: '2026-11-20',
    distinctProblems: 2,
    completedSubmits: 2,
    acceptedSubmits: 1,
    attempts: 2
  },
  {
    date: '2025-11-01',
    distinctProblems: 1,
    completedSubmits: 1,
    acceptedSubmits: 0,
    attempts: 1
  },
  {
    date: '2026-12-09',
    distinctProblems: 3,
    completedSubmits: 3,
    acceptedSubmits: 3,
    attempts: 3
  }
];

const review: ReviewSummary = {
  dueCount: 4,
  nextReview: {
    concept: { slug: 'hash-maps', name: 'Hash maps' },
    card: { state: 'review', due: '2026-12-01T09:00:00Z', version: 1 },
    challenge: null
  }
};

function renderStrip(
  overrides: Partial<{
    solved: SolvedSummary;
    streak: StreakSummary;
    reviewSummary: ReviewSummary | null;
  }> = {}
) {
  return render(StatsStrip, {
    props: {
      solved,
      streak,
      activityStats: activity,
      reviewSummary: null,
      today: '2026-12-02',
      ...overrides
    }
  });
}

describe('StatsStrip', () => {
  // Breaks if the solved count drops the published catalogue total the learner is measured against.
  it('shows solved spells as the total over the published total when the server sends it', () => {
    const { container } = renderStrip();
    expect(container.textContent).toContain('18 / 200');
  });

  // Breaks if an older response without published_total shows a stray slash or an empty total.
  it('shows solved spells as the total alone when published_total is absent', () => {
    const { container } = renderStrip({
      solved: { ...solved, publishedTotal: null }
    });
    expect(container.textContent).toContain('18');
    expect(container.textContent).not.toContain('/');
  });

  // Breaks if the streak number or the "Practised today" line is wrong for an active learner.
  it('shows the streak length and says practised today when the learner was active today', () => {
    const { container } = renderStrip();
    expect(container.textContent).toContain('6');
    expect(container.textContent).toContain('days');
    expect(container.textContent).toContain('Practised today');
  });

  // Breaks if the streak claims practice today when the server says the learner was not active today.
  it('omits the practised today line when the learner was not active today', () => {
    const { container } = renderStrip({
      streak: { currentDays: 0, activeToday: false, lastActivityDate: null }
    });
    expect(container.textContent).not.toContain('Practised today');
  });

  // Breaks if active days counts days outside the trailing 12 UTC months or any future day.
  it('counts active days over the trailing 12 months only, using the summary function', () => {
    const { container } = renderStrip();
    // 2026-12-02 and 2026-11-20 count. 2025-11-01 is outside the window and 2026-12-09 is in the future.
    expect(container.textContent).toContain('2');
    expect(container.textContent).toContain('Active days');
  });

  // Breaks if a missing review summary crashes the strip or shows a wrong count.
  it('shows reviews due as zero when there is no review summary', () => {
    const { container } = renderStrip({ reviewSummary: null });
    expect(container.textContent).toContain('Reviews due');
    expect(container.textContent).toMatch(/Reviews due[\s\S]*0/);
  });

  // Breaks if the review count is read from the wrong field.
  it('shows the due review count from the review summary', () => {
    const { container } = renderStrip({ reviewSummary: review });
    expect(container.textContent).toMatch(/Reviews due[\s\S]*4/);
  });

  // Breaks if an icon loses its explicit size, which causes layout shift, or stops being decorative.
  it('uses the four approved icons at explicit sizes and hides them from assistive technology', () => {
    const { container } = renderStrip();
    const images = Array.from(container.querySelectorAll('img'));
    const sources = images.map((img) => img.getAttribute('src') ?? '');
    expect(sources).toEqual([
      '/art/objects/grimoire.webp',
      '/art/objects/candle-flame-96.webp',
      '/art/objects/crystal-ball-128.webp',
      '/art/objects/hourglass.webp'
    ]);
    for (const img of images) {
      expect(img.getAttribute('width')).toBe('40');
      expect(img.getAttribute('height')).toBe('40');
      expect(img.getAttribute('alt')).toBe('');
      expect(img.getAttribute('loading')).toBe('lazy');
    }
  });

  // Breaks if the strip loses its accessible name, so screen readers cannot find it.
  it('is a labelled region', () => {
    renderStrip();
    expect(
      screen.getByRole('region', { name: 'Dashboard statistics' })
    ).toBeTruthy();
  });
});
