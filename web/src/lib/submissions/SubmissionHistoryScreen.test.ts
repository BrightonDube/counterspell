// Tests for complete submission history (dashboard-redesign T10, DR-6).
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session.svelte.js';
import SubmissionHistoryScreen from './SubmissionHistoryScreen.svelte';
import type { SubmissionHistoryItem, SubmissionHistoryPage } from './types';

const run: SubmissionHistoryItem = {
  id: '00000000-0000-0000-0000-00000000abcd',
  problemSlug: 'two-sum',
  problem: { slug: 'two-sum', title: 'Two Sum', difficulty: 'easy' },
  lang: 'python',
  mode: 'submit',
  status: 'completed',
  verdict: 'accepted',
  passed: 12,
  total: 12,
  score: 100,
  createdAt: '2026-11-15T08:00:00Z',
  finishedAt: '2026-11-15T08:00:02Z'
};

function page(
  items = [run],
  nextCursor: string | null = null
): SubmissionHistoryPage {
  return { items, nextCursor };
}

describe('SubmissionHistoryScreen', () => {
  beforeEach(() => {
    session.status = 'signed_in';
  });
  afterEach(() => {
    cleanup();
    session.user = null;
    session.capabilities = null;
    session.status = 'unknown';
  });

  // Breaks if Run and Submit modes are indistinguishable or verdict facts are hidden (DR-6).
  it('renders mode, verdict and test counts in words', async () => {
    render(SubmissionHistoryScreen, { props: { load: async () => page() } });
    expect(await screen.findByText('Two Sum')).toBeTruthy();
    expect(screen.getByText(/Submit/)).toBeTruthy();
    expect(screen.getByText('Accepted')).toBeTruthy();
    expect(screen.getByText(/12\/12 tests/)).toBeTruthy();
    expect(screen.getByText(/Started 15 Nov 2026, 08:00:00 UTC/)).toBeTruthy();
    expect(screen.getByText(/finished 15 Nov 2026, 08:00:02 UTC/)).toBeTruthy();
    const itemText =
      screen.getByRole('listitem').textContent?.replace(/\s+/g, ' ') ?? '';
    expect(itemText).toContain(
      'Submit · python · 12/12 tests · Started 15 Nov 2026, 08:00:00 UTC · finished 15 Nov 2026, 08:00:02 UTC'
    );
  });

  // Breaks if older history is unreachable or the cursor is not forwarded (DR-6).
  it('loads the next page with the server cursor and appends it', async () => {
    const older: SubmissionHistoryItem = {
      ...run,
      id: '00000000-0000-0000-0000-00000000ef01',
      mode: 'run',
      verdict: 'wrong_answer',
      passed: 3,
      total: 4,
      score: 75
    };
    const load = vi.fn(async (cursor?: string) =>
      cursor ? page([older], null) : page([run], 'cursor-1')
    );
    render(SubmissionHistoryScreen, { props: { load } });
    await fireEvent.click(
      await screen.findByRole('button', { name: 'Load older submissions' })
    );
    expect(load).toHaveBeenLastCalledWith('cursor-1');
    expect(await screen.findByText('Wrong answer')).toBeTruthy();
  });

  // Breaks if a later-page failure discards rows already loaded or leaves pagination stuck loading (DR-6).
  it('keeps loaded rows and re-enables pagination when an older page fails', async () => {
    const load = vi.fn(async (cursor?: string) => {
      if (cursor) throw new Error('older page unavailable');
      return page([run], 'cursor-1');
    });
    render(SubmissionHistoryScreen, { props: { load } });
    const button = await screen.findByRole('button', {
      name: 'Load older submissions'
    });
    await fireEvent.click(button);
    expect(await screen.findByText('Two Sum')).toBeTruthy();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Load older submissions' })
    ).toHaveProperty('disabled', false);
  });

  // Breaks if a legacy row is hidden, crashes the page, or receives invented catalogue metadata (DR-6).
  it('shows a legacy row slug without inventing missing problem metadata', async () => {
    const legacy: SubmissionHistoryItem = {
      ...run,
      id: '00000000-0000-0000-0000-00000000ef03',
      problemSlug: 'retired-problem',
      problem: null
    };
    render(SubmissionHistoryScreen, {
      props: { load: async () => page([legacy], null) }
    });
    expect(await screen.findByText('retired-problem')).toBeTruthy();
    expect(screen.getByText('Problem details unavailable')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'retired-problem' })).toBeNull();
  });

  // Breaks if an empty history is blank or fabricated (DR-6).
  it('shows a truthful empty state', async () => {
    render(SubmissionHistoryScreen, {
      props: { load: async () => page([], null) }
    });
    expect(await screen.findByText('No submissions yet.')).toBeTruthy();
  });
});
