// Tests for the dashboard screen states (dashboard-fsrs T09, DASH-9). The request is injected, so no test calls
// the network. Each test names the break it catches.
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within
} from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '../api/client';
import { session } from '../auth/session.svelte.js';
import { parseDashboard, type DashboardView } from './types';
import DashboardScreen from './DashboardScreen.svelte';

const emptyView = parseDashboard({
  solved: { total: 0, by_difficulty: { easy: 0, medium: 0, hard: 0 } },
  streak: { current_days: 0, active_today: false, last_activity_date: null },
  weak_concepts: [],
  recent_submissions: [],
  active_submissions: [],
  recent_judged_submissions: [],
  suggested_challenges: [],
  activity_days: [],
  activity_stats: []
});

const populatedRaw = {
  solved: { total: 1, by_difficulty: { easy: 1, medium: 0, hard: 0 } },
  streak: {
    current_days: 2,
    active_today: true,
    last_activity_date: '2026-11-15'
  },
  weak_concepts: [
    {
      slug: 'hash-maps',
      name: 'Hash maps',
      failure_count: 2,
      last_failed_at: '2026-11-14T18:20:00Z'
    }
  ],
  recent_submissions: [
    {
      id: '00000000-0000-0000-0000-00000000abcd',
      problem: { slug: 'two-sum', title: 'Two Sum', difficulty: 'easy' },
      lang: 'python',
      mode: 'submit',
      status: 'completed',
      verdict: 'wrong_answer',
      passed: 3,
      total: 12,
      score: 25,
      created_at: '2026-11-15T08:00:00Z',
      finished_at: '2026-11-15T08:00:02Z'
    },
    {
      id: '00000000-0000-0000-0000-00000000ef01',
      problem: {
        slug: 'lookup-pairs',
        title: 'Lookup Pairs',
        difficulty: 'medium'
      },
      lang: 'javascript',
      mode: 'run',
      status: 'queued',
      verdict: null,
      passed: null,
      total: null,
      score: null,
      created_at: '2026-11-15T09:00:00Z',
      finished_at: null
    }
  ],
  active_submissions: [
    {
      id: '00000000-0000-0000-0000-00000000ef01',
      problem_slug: 'lookup-pairs',
      problem: {
        slug: 'lookup-pairs',
        title: 'Lookup Pairs',
        difficulty: 'medium'
      },
      lang: 'javascript',
      mode: 'run',
      status: 'queued',
      verdict: null,
      passed: null,
      total: null,
      score: null,
      created_at: '2026-11-15T09:00:00Z',
      finished_at: null
    }
  ],
  activity_days: ['2026-11-15', '2026-11-14'],
  activity_stats: [
    {
      date: '2026-11-15',
      distinct_problems: 2,
      completed_submits: 2,
      accepted_submits: 0
    },
    {
      date: '2026-11-14',
      distinct_problems: 1,
      completed_submits: 1,
      accepted_submits: 0
    }
  ],
  recent_judged_submissions: [
    {
      id: '00000000-0000-0000-0000-00000000abcd',
      problem_slug: 'two-sum',
      problem: { slug: 'two-sum', title: 'Two Sum', difficulty: 'easy' },
      lang: 'python',
      mode: 'submit',
      status: 'completed',
      verdict: 'wrong_answer',
      passed: 3,
      total: 12,
      score: 25,
      created_at: '2026-11-15T08:00:00Z',
      finished_at: '2026-11-15T08:00:02Z'
    }
  ],
  suggested_challenges: [
    {
      slug: 'pairs-four',
      title: 'Pairs Four',
      difficulty: 'hard',
      concepts: [{ slug: 'hash-maps', name: 'Hash maps' }],
      reason: 'practice_weak_concept'
    }
  ]
};

const populatedView = parseDashboard(populatedRaw);

function signedOut(): ApiRequestError {
  return new ApiRequestError(
    401,
    'unauthenticated',
    'Sign in to view your dashboard.'
  );
}

function unavailable(): ApiRequestError {
  return new ApiRequestError(
    503,
    'dashboard_unavailable',
    'Your dashboard is unavailable right now.'
  );
}

describe('DashboardScreen', () => {
  // These tests drive the dashboard's own request, so the shared session reads
  // as signed in — session.load() resolves instantly and nothing hits fetch.
  beforeEach(() => {
    session.status = 'signed_in';
  });

  afterEach(() => {
    cleanup();
    session.user = null;
    session.capabilities = null;
    session.status = 'unknown';
  });

  // Breaks if the page shows nothing while the request is in flight, so the learner cannot tell it is loading.
  it('shows a loading message while the dashboard is being fetched', () => {
    render(DashboardScreen, {
      props: { load: () => new Promise<DashboardView>(() => {}) }
    });
    expect(screen.getByText('Loading dashboard')).toBeTruthy();
  });

  // Breaks if a known-signed-out visit still fires the dashboard request — the
  // session answer already says who is visiting; probing costs a console-noisy 401 (AUD-19/AUD-20).
  it('skips the dashboard request entirely when the session says signed out', async () => {
    session.status = 'signed_out';
    const load = vi.fn(() => Promise.resolve(populatedView));
    render(DashboardScreen, { props: { load } });

    const link = await screen.findByRole('link', { name: 'Sign in' });
    expect(link.getAttribute('href')).toBe('/login?return_to=/dashboard');
    expect(load).not.toHaveBeenCalled();
  });

  // Breaks if a signed-out visitor gets an error instead of a link back into sign-in.
  it('shows a sign-in prompt that returns to the dashboard when the visitor is signed out', async () => {
    render(DashboardScreen, {
      props: { load: () => Promise.reject(signedOut()) }
    });
    const link = await screen.findByRole('link', { name: 'Sign in' });
    expect(link.getAttribute('href')).toBe('/login?return_to=/dashboard');
  });

  // Breaks if a database failure leaves the page blank, or a retry does not refetch the dashboard.
  it('shows the safe error and a retry control, and retry loads the dashboard again', async () => {
    let calls = 0;
    const load = async () => {
      calls += 1;
      if (calls === 1) throw unavailable();
      return populatedView;
    };
    render(DashboardScreen, { props: { load } });

    expect(
      await screen.findByText('Your dashboard is unavailable right now.')
    ).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Two Sum')).toBeTruthy();
    expect(calls).toBe(2);
  });

  // Breaks if the compact statistics strip loses any of the four decision metrics (DR-1).
  it('shows problems solved, streak, active days and reviews due in one compact statistics region', async () => {
    render(DashboardScreen, { props: { load: async () => populatedView } });

    const region = await screen.findByRole('region', {
      name: 'Practice summary'
    });
    expect(region.textContent).toContain('Problems solved');
    expect(region.textContent).toContain('Current streak');
    expect(region.textContent).toContain('Active days · 12 months');
    expect(region.textContent).toContain('Reviews due');
    expect(region.textContent).toContain('2');
  });

  // Breaks if difficulty is returned to separate cards or its proportions are not exposed accessibly (DR-1).
  it('shows one truthful horizontal difficulty distribution', async () => {
    render(DashboardScreen, { props: { load: async () => populatedView } });

    const meter = await screen.findByRole('img', {
      name: /Difficulty distribution/
    });
    expect(meter.getAttribute('aria-label')).toContain('Easy 1');
    expect(meter.getAttribute('aria-label')).toContain('Medium 0');
    expect(meter.getAttribute('aria-label')).toContain('Hard 0');
    expect(screen.queryByRole('heading', { name: 'Easy' })).toBeNull();
  });

  // Breaks if the primary challenge is buried below the calendar or secondary list (DR-2).
  it('promotes the first recommended challenge immediately below the statistics', async () => {
    render(DashboardScreen, { props: { load: async () => populatedView } });

    const action = await screen.findByRole('region', { name: 'Next practice' });
    expect(action.textContent).toContain('Pairs Four');
    expect(action.textContent).toContain('Practice a weak concept');
    const practice = screen.getByRole('region', { name: 'Practice activity' });
    expect(
      action.compareDocumentPosition(practice) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  // Breaks if dashboard history silently mixes Run rows into final judged submissions or loses the complete-history link (DR-5/DR-6).
  it('shows concise judged submissions and links to complete history', async () => {
    render(DashboardScreen, { props: { load: async () => populatedView } });

    expect(
      await screen.findByRole('heading', { name: 'Recent submissions' })
    ).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Recent runs' })).toBeNull();
    const recent = screen.getByRole('region', { name: 'Recent submissions' });
    expect(within(recent).queryByText('Lookup Pairs')).toBeNull();
    expect(
      screen
        .getByRole('link', { name: 'View all submissions' })
        .getAttribute('href')
    ).toBe('/dashboard/submissions');
  });

  // Breaks if visual margin is the only separation inside copy read by assistive technology.
  it('keeps real whitespace in streak and submission metadata copy', async () => {
    render(DashboardScreen, { props: { load: async () => populatedView } });

    const summary = await screen.findByRole('region', {
      name: 'Practice summary'
    });
    const summaryText = summary.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(summaryText).toContain('2 days');
    const recent = screen.getByRole('region', { name: 'Recent submissions' });
    const recentText = recent.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(recentText).toContain('python · Submit · 3/12 tests');
  });

  // Breaks if the bulky calendar remains instead of the contribution heatmap (DR-3).
  it('replaces the bulky calendar with the contribution heatmap', async () => {
    render(DashboardScreen, { props: { load: async () => populatedView } });

    expect(
      await screen.findByRole('heading', { name: 'Practice activity' })
    ).toBeTruthy();
    expect(
      screen.queryByRole('heading', { name: 'Practice calendar' })
    ).toBeNull();
    expect(screen.getByRole('button', { name: '3 months' })).toBeTruthy();
  });

  // Breaks if review priority is not reflected in the primary action (DR-2).
  it('makes a due review the prominent next practice action', async () => {
    const withReview = parseDashboard({
      ...structuredClone(populatedRaw),
      review_summary: {
        due_count: 2,
        next_review: {
          concept: { slug: 'hash-maps', name: 'Hash maps' },
          card: { state: 'review', due: '2026-11-15T09:00:00Z', version: 4 },
          challenge: {
            kind: 'sibling',
            slug: 'review-gym',
            title: 'Review Gym',
            difficulty: 'hard'
          }
        }
      }
    });
    render(DashboardScreen, { props: { load: async () => withReview } });

    const action = await screen.findByRole('region', { name: 'Next practice' });
    expect(action.textContent).toContain('Review Gym');
    expect(action.textContent).toContain('Spaced repetition');
    expect(action.textContent).toContain('2 reviews due');
    expect(action.className).not.toContain('shadow-');
    expect(
      within(action).getByText('Spaced repetition').className
    ).not.toContain('rounded-full');
  });

  // Breaks if an unfinished legacy row is visible as active practice but the page simultaneously claims there is no practice.
  it('does not show the no-practice empty state when only an active legacy row exists', async () => {
    const activeOnly = parseDashboard({
      solved: { total: 0, by_difficulty: { easy: 0, medium: 0, hard: 0 } },
      streak: {
        current_days: 0,
        active_today: false,
        last_activity_date: null
      },
      weak_concepts: [],
      recent_submissions: [],
      active_submissions: [
        {
          id: '00000000-0000-0000-0000-00000000ac01',
          problem_slug: 'retired-active',
          problem: null,
          lang: 'python',
          mode: 'submit',
          status: 'compiling',
          verdict: null,
          passed: null,
          total: null,
          score: null,
          created_at: '2026-11-15T09:00:00Z',
          finished_at: null
        }
      ],
      recent_judged_submissions: [],
      suggested_challenges: [],
      activity_days: [],
      activity_stats: []
    });
    render(DashboardScreen, { props: { load: async () => activeOnly } });

    const summary = await screen.findByRole('region', {
      name: 'Practice summary'
    });
    expect(summary.textContent).toContain('retired-active');
    expect(screen.queryByText('No practice yet')).toBeNull();
  });

  // Breaks if a new learner sees fabricated progress or an empty page with no explanation.
  it('shows a clear empty state for a learner with no activity, without fabricated progress', async () => {
    render(DashboardScreen, { props: { load: async () => emptyView } });

    expect(await screen.findByText('No practice yet')).toBeTruthy();
    // Links are real navigation only: break room and catalogue/history, never fabricated progress (DR-1/DR-6).
    const hrefs = screen
      .queryAllByRole('link')
      .map((link) => link.getAttribute('href'));
    expect(hrefs).toContain('/break');
    expect(hrefs).toContain('/problems');
    expect(hrefs).toContain('/dashboard/submissions');
  });

  // Breaks if the solved count, streak, weak concept or recent submission is missing or shows the wrong words (DR-1/DR-5).
  it('shows solved counts, streak, weak concepts and recent submissions in words', async () => {
    render(DashboardScreen, { props: { load: async () => populatedView } });

    expect(await screen.findByText('Hash maps')).toBeTruthy();
    expect(screen.getByText('2 failed attempts')).toBeTruthy();
    expect(screen.getByText('Current streak')).toBeTruthy();
    expect(screen.getByText('Wrong answer')).toBeTruthy();
    // test-change: DR-1.6 preserves active-run state outside the final judged list.
    expect(
      screen.getByRole('region', { name: 'Practice summary' }).textContent
    ).toContain('Queued');
  });

  // Breaks if DR-1.6 loses active-run feedback or the UI invents a verdict before judging finishes.
  it('shows active practice in words without mixing it into final judged submissions', async () => {
    render(DashboardScreen, { props: { load: async () => populatedView } });

    const summary = await screen.findByRole('region', {
      name: 'Practice summary'
    });
    expect(summary.textContent).toContain('Active now');
    expect(summary.textContent).toContain('Lookup Pairs');
    expect(summary.textContent).toContain('Run · Queued');
    const recent = screen.getByRole('region', { name: 'Recent submissions' });
    expect(within(recent).queryByText('Lookup Pairs')).toBeNull();
    expect(within(recent).queryByText('Queued')).toBeNull();
  });

  // Breaks if legacy dashboard rows disappear, become dead links, or gain fabricated catalogue titles (DR-5).
  it('shows the recorded slug and unavailable metadata for legacy active and judged rows', async () => {
    const legacy = parseDashboard({
      ...structuredClone(populatedRaw),
      active_submissions: [
        {
          ...structuredClone(populatedRaw.active_submissions[0]),
          problem_slug: 'retired-active',
          problem: null
        }
      ],
      recent_judged_submissions: [
        {
          ...structuredClone(populatedRaw.recent_judged_submissions[0]),
          problem_slug: 'retired-judged',
          problem: null
        }
      ]
    });
    render(DashboardScreen, { props: { load: async () => legacy } });

    const summary = await screen.findByRole('region', {
      name: 'Practice summary'
    });
    expect(summary.textContent).toContain('retired-active');
    const recent = screen.getByRole('region', { name: 'Recent submissions' });
    expect(recent.textContent).toContain('retired-judged');
    expect(screen.getAllByText('Problem details unavailable')).toHaveLength(2);
    expect(screen.queryByRole('link', { name: /retired-active/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /retired-judged/ })).toBeNull();
  });

  // Breaks if DR-1.6 truncates active practice state: learners need every in-flight run, not an arbitrary subset.
  it('shows every active practice run instead of truncating the active list', async () => {
    const activeRun = (
      id: string,
      slug: string,
      title: string,
      createdAt: string
    ) => ({
      id,
      problem_slug: slug,
      problem: { slug, title, difficulty: 'medium' },
      lang: 'javascript',
      mode: 'run',
      status: 'running',
      verdict: null,
      passed: null,
      total: null,
      score: null,
      created_at: createdAt,
      finished_at: null
    });
    const threeActive = parseDashboard({
      ...populatedRaw,
      active_submissions: [
        activeRun(
          '00000000-0000-0000-0000-00000000a001',
          'lookup-pairs',
          'Lookup Pairs',
          '2026-11-15T09:00:00Z'
        ),
        activeRun(
          '00000000-0000-0000-0000-00000000a002',
          'sum-four',
          'Sum Four',
          '2026-11-15T09:01:00Z'
        ),
        activeRun(
          '00000000-0000-0000-0000-00000000a003',
          'grid-paths',
          'Grid Paths',
          '2026-11-15T09:02:00Z'
        )
      ],
      recent_submissions: [populatedRaw.recent_submissions[0]]
    });

    render(DashboardScreen, { props: { load: async () => threeActive } });

    const summary = await screen.findByRole('region', {
      name: 'Practice summary'
    });
    expect(summary.textContent).toContain('Lookup Pairs');
    expect(summary.textContent).toContain('Sum Four');
    expect(summary.textContent).toContain('Grid Paths');
  });

  // Breaks if the heatmap is wrapped in a labelled region AND declares its own duplicate landmark (DR-3/AUD-16).
  it('exposes practice activity as exactly one named region', async () => {
    render(DashboardScreen, { props: { load: async () => populatedView } });

    await screen.findByRole('heading', { name: 'Practice activity' });
    expect(
      screen.getAllByRole('region', { name: 'Practice activity' })
    ).toHaveLength(1);
  });

  // Breaks if a suggestion loses its link, its reason, or shows an invented verdict on the active run.
  it('links each suggestion to its problem and labels why it was suggested', async () => {
    render(DashboardScreen, { props: { load: async () => populatedView } });

    const link = await screen.findByRole('link', { name: /Pairs Four/ });
    expect(link.getAttribute('href')).toBe('/problems/pairs-four');
    expect(screen.getByText(/Practice a weak concept/)).toBeTruthy();
    expect(screen.queryByText('Accepted')).toBeNull();
  });

  // Breaks if a response the page cannot read shows an empty dashboard instead of the error state with retry.
  it('shows the error state, not an empty dashboard, when the response cannot be read', async () => {
    const malformed = new ApiRequestError(
      200,
      'malformed',
      'The server sent a response this page cannot read.'
    );
    render(DashboardScreen, {
      props: { load: () => Promise.reject(malformed) }
    });

    expect(
      await screen.findByText(
        'The server sent a response this page cannot read.'
      )
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.queryByText('No practice yet')).toBeNull();
  });

  // Breaks if the loading state has no decorative lantern, or the lantern lacks an explicit size and empty alt text.
  it('shows the orange lantern as decoration with explicit size while loading', () => {
    const { container } = render(DashboardScreen, {
      props: { load: () => new Promise<DashboardView>(() => {}) }
    });
    const image = container.querySelector('img');
    expect(image?.getAttribute('src')).toBe(
      '/art/familiar/jack-o-lantern-orange.webp'
    );
    expect(image?.getAttribute('alt')).toBe('');
    expect(image?.getAttribute('width')).toBe('96');
    expect(image?.getAttribute('height')).toBe('96');
  });

  // Breaks if the no-activity state shows no friendly lantern, or uses the celebration lantern for an empty state.
  it('uses the orange lantern on the empty state', async () => {
    const { container } = render(DashboardScreen, {
      props: { load: async () => emptyView }
    });
    await screen.findByText('No practice yet');
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      '/art/familiar/jack-o-lantern-orange.webp'
    );
    expect(container.querySelector('.art')?.className).not.toContain('centred');
  });

  // Breaks if the poison lantern (reserved for success) appears on a run that was not accepted.
  it('uses the poison lantern only when the newest run was accepted', async () => {
    const accepted = parseDashboard({
      ...structuredClone(populatedRaw),
      recent_submissions: [
        {
          ...structuredClone(populatedRaw.recent_submissions[0]),
          verdict: 'accepted'
        }
      ],
      recent_judged_submissions: [
        {
          ...structuredClone(populatedRaw.recent_judged_submissions[0]),
          verdict: 'accepted'
        }
      ]
    });
    const { container } = render(DashboardScreen, {
      props: { load: async () => accepted }
    });
    await screen.findByText('Recent submissions');
    const sources = Array.from(container.querySelectorAll('img')).map((image) =>
      image.getAttribute('src')
    );
    expect(sources).toContain('/art/familiar/jack-o-lantern-poison.webp');
  });

  // Breaks if a failed newest run still shows the celebration lantern.
  it('does not show the poison lantern when the newest run was not accepted', async () => {
    const { container } = render(DashboardScreen, {
      props: { load: async () => populatedView }
    });
    await screen.findByText('Recent submissions');
    const sources = Array.from(container.querySelectorAll('img')).map((image) =>
      image.getAttribute('src')
    );
    expect(sources).not.toContain('/art/familiar/jack-o-lantern-poison.webp');
  });

  // Breaks if a due review is indistinguishable from a normal suggestion in the prominent action (DR-2).
  it('labels a due review as spaced repetition with its concept and challenge', async () => {
    const withReview = parseDashboard({
      ...structuredClone(populatedRaw),
      review_summary: {
        due_count: 2,
        next_review: {
          concept: { slug: 'hash-maps', name: 'Hash maps' },
          card: { state: 'review', due: '2026-11-15T09:00:00Z', version: 4 },
          challenge: {
            kind: 'sibling',
            slug: 'review-gym',
            title: 'Review Gym',
            difficulty: 'hard'
          }
        }
      }
    });
    render(DashboardScreen, { props: { load: async () => withReview } });

    const action = await screen.findByRole('region', { name: 'Next practice' });
    expect(action.textContent).toContain('Spaced repetition');
    expect(action.textContent).toContain('2 reviews due');
    expect(action.textContent).toContain('Hash maps');
    const link = screen.getByRole('link', { name: 'Start practice' });
    expect(link.getAttribute('href')).toBe('/problems/review-gym');
  });

  // Breaks if zero due reviews are hidden or fabricated into a review action (DR-1/DR-2).
  it('shows zero reviews due in the statistics without a standalone review card', async () => {
    render(DashboardScreen, { props: { load: async () => populatedView } });

    const summary = await screen.findByRole('region', {
      name: 'Practice summary'
    });
    expect(summary.textContent).toContain('Reviews due');
    expect(screen.queryByRole('heading', { name: 'Review due' })).toBeNull();
  });

  // Breaks if the candle ledger and recent submissions stop sharing the 62:38 split row, so the ledger loses its place beside the submissions (dashboard-grimoire-v3 T46, DSH-1).
  it('places the candle ledger and recent submissions side by side in one split row', async () => {
    const { container } = render(DashboardScreen, {
      props: { load: async () => populatedView }
    });
    const ledger = await screen.findByRole('grid', { name: /Practice by day/ });
    const split = container.querySelector('.dash-split');
    expect(split).not.toBeNull();
    expect(split?.contains(ledger)).toBe(true);
    expect(split?.textContent).toContain('Recent submissions');
  });

  // Breaks if the loading state shows no skeleton, so the page jumps when the data arrives (dashboard-grimoire-v3 T47, 14.1).
  it('keeps a busy skeleton layout while the dashboard loads', () => {
    const { container } = render(DashboardScreen, {
      props: { load: () => new Promise<DashboardView>(() => {}) }
    });
    const busy = container.querySelector('[aria-busy="true"]');
    expect(busy).not.toBeNull();
    expect(busy?.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
  });
});
