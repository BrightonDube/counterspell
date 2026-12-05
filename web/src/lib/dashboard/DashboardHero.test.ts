// dashboard-grimoire-v3 T30 and T32: the dashboard hero (Requirements 10.1 to 10.8, 1.4, 2.2, 3.5, 5.5, 5.7). Each test
// names the break it catches. Fixtures are hand-written. The catalogue client and navigation are fakes, and the CSS is
// read from disk because Vitest returns stylesheet imports as an empty string.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardHero from './DashboardHero.svelte';
import type { ReviewCard, ReviewSummary, SuggestedChallenge } from './types';
import { goto } from '$app/navigation';
import { loadCatalogue } from '../catalogue/client';
import type { CatalogueList, CatalogueProblem } from '../catalogue/types';

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('../catalogue/client', () => ({ loadCatalogue: vi.fn() }));

const heroCss = readFileSync(
  join(process.cwd(), 'src/lib/dashboard/dashboard-hero.css'),
  'utf8'
);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {}
  }));
  vi.stubGlobal('IntersectionObserver', undefined);
});

const sliding: SuggestedChallenge = {
  slug: 'longest-run',
  title: 'Longest run',
  difficulty: 'medium',
  concepts: [
    { slug: 'sliding-window', name: 'Sliding window' },
    { slug: 'arrays', name: 'Arrays' }
  ],
  reason: 'practice_weak_concept'
};

const card = {
  state: 'review',
  due: '2026-12-03',
  version: 1
} as unknown as ReviewCard;

function review(dueCount: number): ReviewSummary {
  return {
    dueCount,
    nextReview: {
      concept: { slug: 'hash-maps', name: 'Hash maps' },
      card,
      challenge: {
        slug: 'two-sum',
        title: 'Two Sum',
        difficulty: 'easy',
        kind: 'sibling'
      }
    }
  };
}

function problem(
  slug: string,
  status: CatalogueProblem['status']
): CatalogueProblem {
  return {
    slug,
    title: slug,
    difficulty: 'easy',
    track: { slug: 'arrays', name: 'Arrays' },
    concepts: [],
    status
  };
}

function catalogue(problems: CatalogueProblem[]): CatalogueList {
  return { problems, totalPublished: problems.length };
}

describe('DashboardHero text zone (T30)', () => {
  // Breaks if a due review is ignored and the hero features a plain suggestion instead.
  it('features the review challenge and labels it Spaced review', () => {
    render(DashboardHero, {
      props: { suggestedChallenges: [sliding], reviewSummary: review(2) }
    });
    expect(screen.getByText('Spaced review')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Two Sum/ })).toBeTruthy();
  });

  // Breaks if the hero features no problem when nothing is due.
  it('features the first suggested challenge when no review is due', () => {
    render(DashboardHero, {
      props: { suggestedChallenges: [sliding], reviewSummary: null }
    });
    expect(screen.getByText('Recommended next')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Longest run/ })).toBeTruthy();
  });

  // Breaks if the hero crowds the page with several concept chips, which the design forbids.
  it('shows at most one concept chip, linking into the Grimoire filter', () => {
    render(DashboardHero, {
      props: { suggestedChallenges: [sliding], reviewSummary: null }
    });
    const chips = screen.getAllByRole('link', {
      name: /Sliding window|Arrays/
    });
    expect(chips.length).toBe(1);
    expect(chips[0].getAttribute('href')).toBe(
      '/problems?concept=sliding-window'
    );
  });

  // Breaks if the reason sentence is written in the component instead of coming from the shared selector.
  it('shows the reason sentence from selectPrimaryAction', () => {
    render(DashboardHero, {
      props: { suggestedChallenges: [sliding], reviewSummary: null }
    });
    expect(
      screen.getByText('Practice a weak concept: Sliding window, Arrays.')
    ).toBeTruthy();
  });

  // Breaks if a due line appears with nothing due, which would tell the learner a false task.
  it('shows the due line only when reviews are due', () => {
    const { unmount } = render(DashboardHero, {
      props: { suggestedChallenges: [sliding], reviewSummary: review(0) }
    });
    expect(screen.queryByText(/Reviews due:/)).toBeNull();
    unmount();
    render(DashboardHero, {
      props: { suggestedChallenges: [sliding], reviewSummary: review(3) }
    });
    expect(screen.getByText('Reviews due: 3')).toBeTruthy();
  });

  // Breaks if a new learner with no problems is left with an empty hero and no way to begin.
  it('invites a first spell and links to the Grimoire when nothing is featured', () => {
    render(DashboardHero, {
      props: { suggestedChallenges: [], reviewSummary: null }
    });
    expect(screen.getByText('Your first spell is waiting.')).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: /Browse the problem catalogue/ })
        .getAttribute('href')
    ).toBe('/problems');
  });
});

describe('DashboardHero random unsolved button (T32)', () => {
  // Breaks if the button does nothing, or opens a solved problem.
  it('loads the catalogue and opens the single unsolved problem', async () => {
    vi.mocked(loadCatalogue).mockResolvedValue(
      catalogue([problem('done', 'solved'), problem('open-one', 'unattempted')])
    );
    render(DashboardHero, {
      props: { suggestedChallenges: [], reviewSummary: null }
    });
    await fireEvent.click(
      screen.getByRole('button', { name: 'Random unsolved' })
    );
    await waitFor(() =>
      expect(goto).toHaveBeenCalledWith('/problems/open-one')
    );
    expect(loadCatalogue).toHaveBeenCalledTimes(1);
  });

  // Breaks if an empty pool sends the learner somewhere, or shows nothing to explain it.
  it('stays on the page and says so when every spell is solved', async () => {
    vi.mocked(loadCatalogue).mockResolvedValue(
      catalogue([problem('done', 'solved')])
    );
    render(DashboardHero, {
      props: { suggestedChallenges: [], reviewSummary: null }
    });
    await fireEvent.click(
      screen.getByRole('button', { name: 'Random unsolved' })
    );
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(
        'Every spell is solved.'
      )
    );
    expect(goto).not.toHaveBeenCalled();
  });

  // Breaks if a failed catalogue request crashes the hero or leaves the learner with no message.
  it('stays on the page and reports a failed catalogue load', async () => {
    vi.mocked(loadCatalogue).mockRejectedValue(new Error('network down'));
    render(DashboardHero, {
      props: { suggestedChallenges: [], reviewSummary: null }
    });
    await fireEvent.click(
      screen.getByRole('button', { name: 'Random unsolved' })
    );
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(
        'The catalogue could not load.'
      )
    );
    expect(goto).not.toHaveBeenCalled();
  });

  // Breaks if the button gives no busy signal while the catalogue loads.
  it('marks the button busy while the catalogue loads', async () => {
    let finish: (value: CatalogueList) => void = () => {};
    vi.mocked(loadCatalogue).mockReturnValue(
      new Promise((resolve) => (finish = resolve))
    );
    render(DashboardHero, {
      props: { suggestedChallenges: [], reviewSummary: null }
    });
    const button = screen.getByRole('button', { name: 'Random unsolved' });
    await fireEvent.click(button);
    expect(button.getAttribute('aria-busy')).toBe('true');
    finish(catalogue([problem('open-one', 'attempted')]));
    await waitFor(() =>
      expect(goto).toHaveBeenCalledWith('/problems/open-one')
    );
  });
});

describe('DashboardHero art zone (T32)', () => {
  // Breaks if the hero drops the pale wraith, which the approved layout places in the hero.
  it('shows the pale wraith as decorative art', () => {
    const { container } = render(DashboardHero, {
      props: { suggestedChallenges: [], reviewSummary: null }
    });
    const wraith = container.querySelector(
      'img[src="/art/creatures/wraith-pale.webp"]'
    );
    expect(wraith?.getAttribute('alt')).toBe('');
  });

  // Owner decision 2026-12-03: the pumpkin leaves the hero. The art zone already carries the painted scene, the
  // bats and the wraith, and the Familiar's caption was unreadable over the fog. Breaks if the mascot or its
  // transcript creep back into the hero.
  it('keeps the Familiar and its caption out of the crowded art zone', () => {
    const { container } = render(DashboardHero, {
      props: { suggestedChallenges: [], reviewSummary: null }
    });
    expect(container.querySelector('.hero-art .familiar')).toBeNull();
    expect(container.querySelector('.hero-art .familiar-slot')).toBeNull();
    expect(container.querySelector('.hero-art .caption')).toBeNull();
    expect(container.querySelector('.hero-art .bubble')).toBeNull();
  });

  // Breaks if the hero size drifts from the approved 1200 by 260 to 280 pixel box at 1440 wide.
  it('sizes the hero to 1200 pixels wide, 260 to 280 pixels high, with 32 pixel padding', () => {
    expect(heroCss).toMatch(
      /\.dashboard-hero\s*\{[^}]*width:\s*min\(1200px,\s*100%\);/
    );
    const height = Number(
      /\.dashboard-hero\s*\{[^}]*height:\s*(\d+)px;/.exec(heroCss)?.[1]
    );
    expect(height).toBeGreaterThanOrEqual(260);
    expect(height).toBeLessThanOrEqual(280);
    expect(heroCss).toMatch(/\.dashboard-hero\s*\{[^}]*padding:\s*32px;/);
  });

  // Breaks if the text and art zones stop splitting roughly 55 to 45.
  it('splits the hero 55 to 45 between the text zone and the art zone', () => {
    expect(heroCss).toMatch(/grid-template-columns:\s*55fr\s+45fr;/);
  });

  // Breaks if the buttons sit too close to the hero's bottom edge.
  it('leaves at least 24 pixels below the buttons', () => {
    expect(heroCss).toMatch(/\.hero-actions\s*\{[^}]*margin-bottom:\s*24px;/);
  });
  // Breaks if the wraith is taller than the mobile art zone, which clips its feet (overflow is hidden there).
  it('keeps the wraith inside the 128 pixel mobile art zone', () => {
    const mobile = /@media \(max-width: 767px\)\s*\{([\s\S]*)\}\s*$/.exec(
      heroCss
    )?.[1];
    expect(mobile).toBeDefined();
    const artMin = Number(
      /\.hero-art\s*\{[^}]*min-height:\s*(\d+)px;/.exec(mobile ?? '')?.[1]
    );
    const top = Number(
      /\.wraith-slot\s*\{[^}]*top:\s*(\d+)px;/.exec(mobile ?? '')?.[1]
    );
    const imgHeight = Number(
      /\.wraith-slot\s*:global\(img\)\s*\{[^}]*height:\s*(\d+)px;/.exec(
        mobile ?? ''
      )?.[1]
    );
    expect(artMin).toBe(128);
    expect(top + imgHeight).toBeLessThanOrEqual(artMin);
  });
});
