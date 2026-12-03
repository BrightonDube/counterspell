// dashboard-grimoire-v3 T57 (Requirements 15.8, 15.9, 6.5). Copy is the spec's literal text.
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GrimoireSidebar from './GrimoireSidebar.svelte';
import CandleStreakNudge from './CandleStreakNudge.svelte';

afterEach(() => cleanup());

const schools = [
  { slug: 'arrays', name: 'Arrays', solved: 1, total: 4 },
  { slug: 'stacks', name: 'Stacks', solved: 0, total: 2 }
];
const topics = [
  { slug: 'hash-maps', name: 'Hash maps', count: 5 },
  { slug: 'stacks', name: 'Stacks', count: 4 },
  { slug: 'two-pointers', name: 'Two pointers', count: 3 },
  { slug: 'graphs', name: 'Graphs', count: 2 },
  { slug: 'recursion', name: 'Recursion', count: 1 }
];

describe('GrimoireSidebar', () => {
  it('lists All spells and each school with solved over total, marking the selection', () => {
    render(GrimoireSidebar, {
      props: {
        schools,
        topics,
        selectedSchool: 'arrays',
        streakDays: null,
        onSelectSchool: () => {}
      }
    });
    expect(
      screen
        .getByRole('button', { name: 'All spells' })
        .getAttribute('aria-pressed')
    ).toBe('false');
    const arrays = screen.getByRole('button', { name: /Arrays/ });
    expect(arrays.getAttribute('aria-pressed')).toBe('true');
    expect(arrays.textContent).toContain('1/4');
  });

  it('shows three topics and expands the full list on request', async () => {
    render(GrimoireSidebar, {
      props: {
        schools,
        topics,
        selectedSchool: null,
        streakDays: null,
        onSelectSchool: () => {}
      }
    });
    expect(screen.queryByText('Recursion')).toBeNull();
    const toggle = screen.getByRole('button', { name: 'Show all topics (5)' });
    await fireEvent.click(toggle);
    expect(screen.getByText('Recursion')).toBeTruthy();
  });

  it('reports the school that was pressed', async () => {
    const onSelectSchool = vi.fn();
    render(GrimoireSidebar, {
      props: {
        schools,
        topics,
        selectedSchool: null,
        streakDays: null,
        onSelectSchool
      }
    });
    await fireEvent.click(screen.getByRole('button', { name: /Stacks/ }));
    expect(onSelectSchool).toHaveBeenCalledWith('stacks');
  });
});

describe('CandleStreakNudge', () => {
  it('shows nothing for an anonymous caller or a failed dashboard', () => {
    const { container } = render(CandleStreakNudge, {
      props: { streakDays: null }
    });
    expect(container.textContent?.trim()).toBe('');
  });

  it('asks the learner to light a candle at a streak of zero', () => {
    render(CandleStreakNudge, { props: { streakDays: 0 } });
    expect(
      screen.getByText('Light a candle tonight to start a streak.')
    ).toBeTruthy();
  });

  it('shows the real streak length', () => {
    render(CandleStreakNudge, { props: { streakDays: 41 } });
    expect(
      screen.getByText(
        "One spell a night keeps the streak alive. You're on 41 nights."
      )
    ).toBeTruthy();
  });

  it('gates the candle glow with data-motion', () => {
    const { container } = render(CandleStreakNudge, {
      props: { streakDays: 3 }
    });
    const nudge = container.querySelector('.nudge');
    expect(['on', 'off']).toContain(nudge?.getAttribute('data-motion'));
  });
});
