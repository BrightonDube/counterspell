// Tests for the extra challenges list (dashboard-grimoire-v3 T44, requirements 13.8, 1.1).
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import ExtraChallenges from './ExtraChallenges.svelte';
import type { SuggestedChallenge } from './types';

afterEach(() => cleanup());

const challenges: SuggestedChallenge[] = [
  {
    slug: 'valid-parens',
    title: 'Valid Parens',
    difficulty: 'easy',
    concepts: [{ slug: 'stacks', name: 'Stacks' }],
    reason: 'practice_weak_concept'
  },
  {
    slug: 'min-window',
    title: 'Minimum Window',
    difficulty: 'hard',
    concepts: [{ slug: 'sliding-window', name: 'Sliding window' }],
    reason: 'continue_track'
  }
];

describe('ExtraChallenges', () => {
  // Breaks if the list is not an ordered list of single links.
  it('renders one ordered list row per challenge, each a single link', () => {
    const { container } = render(ExtraChallenges, { props: { challenges } });
    expect(container.querySelectorAll('ol > li')).toHaveLength(2);
    expect(
      screen.getByRole('link', { name: /Valid Parens/ }).getAttribute('href')
    ).toBe('/problems/valid-parens');
  });

  // Breaks if the difficulty is conveyed by colour alone, or if the first concept is dropped.
  it('shows the difficulty label with its shape marker and the first concept', () => {
    render(ExtraChallenges, { props: { challenges } });
    const hard = screen.getByRole('link', { name: /Minimum Window/ });
    expect(hard.textContent).toContain('Hard');
    expect(hard.textContent).toContain('▲');
    expect(hard.textContent).toContain('Sliding window');
  });

  // Breaks if an empty list still renders a heading.
  it('renders nothing when there are no extra challenges', () => {
    render(ExtraChallenges, { props: { challenges: [] } });
    expect(
      screen.queryByRole('heading', { name: 'More spells to try' })
    ).toBeNull();
  });
});
