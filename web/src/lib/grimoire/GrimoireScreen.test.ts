// dashboard-grimoire-v3 T61-T62 (Requirements 17.7, 17.8, 18.1-18.5, 1.2). The catalogue and dashboard loaders are
// injected, and the session is mocked, so the test checks the screen's own rules.
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatalogueList, CatalogueProblem } from '../catalogue/types';
import type { DashboardView } from '../dashboard/types';
import GrimoireScreen from './GrimoireScreen.svelte';

const mockSession = vi.hoisted(() => ({
  status: 'signed_out' as string,
  load: async () => {}
}));

vi.mock('../auth/session.svelte.js', () => ({ session: mockSession }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));

afterEach(() => {
  cleanup();
  mockSession.status = 'signed_out';
});

beforeEach(() => {
  mockSession.status = 'signed_out';
});

function problem(
  slug: string,
  status: CatalogueProblem['status'],
  track = 'arrays'
): CatalogueProblem {
  return {
    slug,
    title: `Title ${slug}`,
    difficulty: 'easy',
    track: { slug: track, name: track === 'arrays' ? 'Arrays' : 'Stacks' },
    concepts: [{ slug: 'hash-maps', name: 'Hash maps' }],
    status
  };
}

const list: CatalogueList = {
  problems: [
    problem('two-sum', 'solved'),
    problem('max-window', 'unattempted'),
    problem('bracket', null, 'stacks')
  ],
  totalPublished: 3
};

function dashboard(currentDays: number): DashboardView {
  return {
    streak: { currentDays, activeToday: false, lastActivityDate: null },
    recentSubmissions: [{ problem: { slug: 'two-sum' } }]
  } as unknown as DashboardView;
}

describe('GrimoireScreen catalogue loading', () => {
  it('shows skeleton placeholders while the catalogue loads', () => {
    const { container } = render(GrimoireScreen, {
      props: {
        loadList: () => new Promise<CatalogueList>(() => {}),
        loadDash: async () => dashboard(0)
      }
    });
    expect(container.querySelector('.skeleton-box')).not.toBeNull();
  });

  it('renders the catalogue rows without loading the dashboard for an anonymous caller', async () => {
    const loadDash = vi.fn(async () => dashboard(4));
    render(GrimoireScreen, { props: { loadList: async () => list, loadDash } });
    await waitFor(() => expect(screen.getAllByRole('link').length).toBe(3));
    expect(loadDash).not.toHaveBeenCalled();
    expect(screen.queryByText(/keeps the streak alive/)).toBeNull();
  });

  it('shows a plain-text error and repeats the request on Try again', async () => {
    let calls = 0;
    const loadList = vi.fn(async () => {
      calls += 1;
      if (calls === 1) throw new Error('offline');
      return list;
    });
    render(GrimoireScreen, {
      props: { loadList, loadDash: async () => dashboard(0) }
    });
    await waitFor(() =>
      expect(
        screen.getByText('The catalogue could not load. Try again shortly.')
      ).toBeTruthy()
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getAllByRole('link').length).toBe(3));
    expect(loadList).toHaveBeenCalledTimes(2);
  });

  it('shows the no-match state with Clear filters when the search matches nothing', async () => {
    render(GrimoireScreen, {
      props: { loadList: async () => list, loadDash: async () => dashboard(0) }
    });
    await waitFor(() => expect(screen.getAllByRole('link').length).toBe(3));
    const input = screen.getByLabelText('Search spells') as HTMLInputElement;
    input.value = 'zzz-no-match';
    await fireEvent.input(input);
    expect(screen.getByText('No spells match these filters')).toBeTruthy();
    await fireEvent.click(
      screen.getByRole('button', { name: 'Clear filters' })
    );
    await waitFor(() => expect(screen.getAllByRole('link').length).toBe(3));
  });

  it('says no spells are published yet when the catalogue is empty', async () => {
    render(GrimoireScreen, {
      props: {
        loadList: async () => ({ problems: [], totalPublished: 0 }),
        loadDash: async () => dashboard(0)
      }
    });
    await waitFor(() =>
      expect(screen.getByText('No spells are published yet')).toBeTruthy()
    );
  });
});

describe('GrimoireScreen dashboard isolation', () => {
  it('loads the dashboard for a signed-in caller and shows the streak nudge', async () => {
    mockSession.status = 'signed_in';
    const loadDash = vi.fn(async () => dashboard(41));
    render(GrimoireScreen, { props: { loadList: async () => list, loadDash } });
    await waitFor(() => expect(loadDash).toHaveBeenCalledOnce());
    await waitFor(() =>
      expect(
        screen.getByText(
          "One spell a night keeps the streak alive. You're on 41 nights."
        )
      ).toBeTruthy()
    );
  });

  it('keeps the catalogue usable when the dashboard fails, and drops the nudge and Continue', async () => {
    mockSession.status = 'signed_in';
    render(GrimoireScreen, {
      props: {
        loadList: async () => list,
        loadDash: async () => {
          throw new Error('boom');
        }
      }
    });
    await waitFor(() => expect(screen.getAllByRole('link').length).toBe(3));
    expect(screen.queryByText(/keeps the streak alive/)).toBeNull();
    expect(
      (screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it('filters rows when a sidebar topic is pressed, and restores them when pressed again', async () => {
    const mixed: CatalogueList = {
      problems: [
        problem('two-sum', 'solved'),
        {
          ...problem('plain-loop', 'unattempted'),
          concepts: [{ slug: 'loops', name: 'Loops' }]
        }
      ],
      totalPublished: 2
    };
    render(GrimoireScreen, {
      props: { loadList: async () => mixed, loadDash: async () => dashboard(0) }
    });
    await waitFor(() => expect(screen.getAllByRole('link').length).toBe(2));
    const topicToggle = screen.getByRole('button', { name: /Hash maps/ });
    await fireEvent.click(topicToggle);
    await waitFor(() => expect(screen.getAllByRole('link').length).toBe(1));
    expect(screen.getByText('Title two-sum')).toBeTruthy();
    expect(topicToggle.getAttribute('aria-pressed')).toBe('true');
    await fireEvent.click(topicToggle);
    await waitFor(() => expect(screen.getAllByRole('link').length).toBe(2));
  });

  it('applies a known ?concept= slug once and ignores an unknown one', async () => {
    const { unmount } = render(GrimoireScreen, {
      props: {
        loadList: async () => list,
        loadDash: async () => dashboard(0),
        concept: 'hash-maps'
      }
    });
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Remove filter: Hash maps' })
      ).toBeTruthy()
    );
    unmount();
    render(GrimoireScreen, {
      props: {
        loadList: async () => list,
        loadDash: async () => dashboard(0),
        concept: 'no-such-topic'
      }
    });
    await waitFor(() => expect(screen.getAllByRole('link').length).toBe(3));
    expect(screen.queryByRole('button', { name: /Remove filter/ })).toBeNull();
  });
});
