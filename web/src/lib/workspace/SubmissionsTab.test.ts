import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import SubmissionsTab from './SubmissionsTab.svelte';
import { ApiRequestError } from '../api/client';
import type { LanguageSummary } from '../api/types';
import type {
  SubmissionHistoryItem,
  SubmissionHistoryPage
} from '../submissions/types';

const languages: LanguageSummary[] = [
  { id: 'python', displayName: 'Python', maxSourceBytes: 65536 }
];
const SIGN_IN = '/login?next=/problems/two-sum';

// Fixture row: a labelled test item, not a real run.
function item(id: string): SubmissionHistoryItem {
  return {
    id,
    mode: 'submit',
    lang: 'python',
    status: 'finished',
    verdict: 'wrong_answer',
    passed: 1,
    total: 3,
    createdAt: '2026-12-01T10:00:00Z',
    finishedAt: '2026-12-01T10:00:02Z',
    problemSlug: 'two-sum',
    problem: null
  } as unknown as SubmissionHistoryItem;
}

function page(
  items: SubmissionHistoryItem[],
  nextCursor: string | null = null
): SubmissionHistoryPage {
  return { items, nextCursor };
}

// Requirements 11.1 to 11.9 (workspace-v3 T41).
describe('SubmissionsTab', () => {
  it('sends the problem filter when the server supports it', async () => {
    const loader = vi.fn().mockResolvedValue(page([]));
    render(SubmissionsTab, {
      props: {
        problem: 'two-sum',
        languages,
        filterSupported: true,
        signInHref: SIGN_IN,
        loader
      }
    });
    await waitFor(() => expect(loader).toHaveBeenCalled());
    expect(loader).toHaveBeenCalledWith(undefined, { problem: 'two-sum' });
  });

  it('shows only the history link and makes no request when the filter is unsupported', () => {
    const loader = vi.fn();
    const view = render(SubmissionsTab, {
      props: {
        problem: 'two-sum',
        languages,
        filterSupported: false,
        signInHref: SIGN_IN,
        loader
      }
    });
    expect(loader).not.toHaveBeenCalled();
    expect(
      view
        .getByRole('link', { name: 'See your full submission history' })
        .getAttribute('href')
    ).toBe('/dashboard/submissions');
  });

  it('shows the empty state with its sentence', async () => {
    const loader = vi.fn().mockResolvedValue(page([]));
    const view = render(SubmissionsTab, {
      props: {
        problem: 'two-sum',
        languages,
        filterSupported: true,
        signInHref: SIGN_IN,
        loader
      }
    });
    await waitFor(() =>
      expect(
        view.getByText(
          'No submissions for this spell yet. Run your code to start a history.'
        )
      ).toBeTruthy()
    );
  });

  it('shows an error with Try again and reloads on press', async () => {
    const loader = vi
      .fn()
      .mockRejectedValueOnce(new ApiRequestError(500, 'internal', 'boom'))
      .mockResolvedValueOnce(page([item('a1')]));
    const view = render(SubmissionsTab, {
      props: {
        problem: 'two-sum',
        languages,
        filterSupported: true,
        signInHref: SIGN_IN,
        loader
      }
    });
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy());
    await fireEvent.click(view.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(view.getByText('Wrong answer')).toBeTruthy());
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('offers a sign-in link on 401', async () => {
    const loader = vi
      .fn()
      .mockRejectedValue(new ApiRequestError(401, 'unauthorized', 'no'));
    const view = render(SubmissionsTab, {
      props: {
        problem: 'two-sum',
        languages,
        filterSupported: true,
        signInHref: SIGN_IN,
        loader
      }
    });
    await waitFor(() =>
      expect(view.getByRole('link', { name: 'Sign in' })).toBeTruthy()
    );
    expect(
      view.getByRole('link', { name: 'Sign in' }).getAttribute('href')
    ).toBe(SIGN_IN);
  });

  it('loads older rows with the before cursor', async () => {
    const loader = vi
      .fn()
      .mockResolvedValueOnce(page([item('a1')], 'cursor-1'))
      .mockResolvedValueOnce(page([item('a2')], null));
    const view = render(SubmissionsTab, {
      props: {
        problem: 'two-sum',
        languages,
        filterSupported: true,
        signInHref: SIGN_IN,
        loader
      }
    });
    await waitFor(() =>
      expect(view.getByRole('button', { name: 'Load older' })).toBeTruthy()
    );
    await fireEvent.click(view.getByRole('button', { name: 'Load older' }));
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(2));
    expect(loader).toHaveBeenLastCalledWith('cursor-1', { problem: 'two-sum' });
  });
});
