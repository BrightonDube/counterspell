// Tests for recent submissions (dashboard-grimoire-v3 T42 and T43, requirements 13.4 to 13.7, 3.6, 3.7, 14.5).
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import RecentSubmissions from './RecentSubmissions.svelte';
import type { DashboardSubmission } from './types';

afterEach(() => cleanup());

function row(overrides: Partial<DashboardSubmission>): DashboardSubmission {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    problemSlug: 'two-sum',
    problem: { slug: 'two-sum', title: 'Two Sum', difficulty: 'easy' },
    lang: 'python',
    mode: 'submit',
    status: 'completed',
    verdict: 'accepted',
    passed: 12,
    total: 12,
    score: 100,
    createdAt: '2026-12-01T09:00:00Z',
    finishedAt: '2026-12-01T09:01:00Z',
    familiarMood: 5,
    ghostFound: null,
    ...overrides
  };
}

describe('RecentSubmissions judged rows (T42)', () => {
  // Breaks if a judged row loses its title, language and passed count, or shows the verdict by colour alone.
  it('shows title, language, passed count and a verdict word with an icon', () => {
    const { container } = render(RecentSubmissions, {
      props: { judged: [row({})], active: [], userKey: 'u' }
    });
    expect(screen.getByText('Two Sum')).toBeTruthy();
    expect(container.textContent).toContain('python · 12/12 tests');
    expect(screen.getByText('Accepted')).toBeTruthy();
    expect(container.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
  });

  // Breaks if a ghost result is not stated in words.
  it('says ghost counterexample when the run found one', () => {
    render(RecentSubmissions, {
      props: {
        judged: [
          row({
            verdict: 'wrong_answer',
            passed: 3,
            total: 12,
            ghostFound: true
          })
        ],
        active: [],
        userKey: 'u'
      }
    });
    expect(screen.getByText('ghost counterexample')).toBeTruthy();
    expect(screen.getByText('Wrong answer')).toBeTruthy();
  });

  // Breaks if a failure uses the pass colour.
  it('marks failures with the failure tone and passes with the pass tone', () => {
    const { container } = render(RecentSubmissions, {
      props: {
        judged: [
          row({ verdict: 'wrong_answer' }),
          row({ id: '22222222-2222-4222-8222-222222222222' })
        ],
        active: [],
        userKey: 'u'
      }
    });
    expect(container.querySelector('[data-tone="fail"]')).toBeTruthy();
    expect(container.querySelector('[data-tone="pass"]')).toBeTruthy();
  });
});

describe('RecentSubmissions active rows, footer and empty state (T43)', () => {
  // Breaks if an active run shows a verdict, or if active rows are not first.
  it('lists active rows first with lifecycle words and no verdict', () => {
    const { container } = render(RecentSubmissions, {
      props: {
        judged: [row({})],
        active: [
          row({
            id: '33333333-3333-4333-8333-333333333333',
            status: 'queued',
            verdict: null,
            finishedAt: null
          })
        ],
        userKey: 'u'
      }
    });
    const rows = Array.from(container.querySelectorAll('li.row'));
    expect(rows[0]?.textContent).toContain('Queued');
    expect(rows[0]?.textContent).not.toContain('Accepted');
  });

  // Breaks if the footer link points elsewhere.
  it('links the footer to the full submissions history', () => {
    render(RecentSubmissions, {
      props: { judged: [row({})], active: [], userKey: 'u' }
    });
    expect(
      screen.getByRole('link', { name: 'All submissions' }).getAttribute('href')
    ).toBe('/dashboard/submissions');
  });

  // Breaks if an empty history shows no invitation or no link to the Grimoire.
  it('shows the invitation and a Grimoire link when there are no runs', () => {
    render(RecentSubmissions, {
      props: { judged: [], active: [], userKey: null }
    });
    expect(
      screen.getByText('No runs yet. Open a spell and press Run.')
    ).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: 'Browse the Grimoire' })
        .getAttribute('href')
    ).toBe('/problems');
  });

  // Breaks if the empty-state mascot floods its slot again: a 192 px picture inside the 72 px wrapper overlapped
  // the invitation copy, and its caption spilled outside the card (owner report 2026-12-03). The empty state
  // renders the compact Familiar — image only, no transcript, sized to its slot.
  it('renders the empty-state mascot compact, without a visible transcript', () => {
    const { container } = render(RecentSubmissions, {
      props: { judged: [], active: [], userKey: null }
    });
    const empty = container.querySelector('.empty');
    expect(empty?.querySelector('.familiar.compact')).not.toBeNull();
    expect(empty?.querySelector('.caption')).toBeNull();
    expect(empty?.querySelector('.bubble')).toBeNull();
    expect(empty?.textContent).not.toContain(
      'The Familiar is asleep until your first run.'
    );
  });
});
