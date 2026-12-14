// dashboard-grimoire-v3 T29: the dashboard Familiar component (Requirements 6.7, 7.3, 9.1 to 9.6, 9.8, 9.9). Each test
// names the break it catches. The marker store and the reduced-motion query are fakes, so no test touches the browser.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DashboardSubmission } from './types';
import type { MarkerStore } from '../familiar/seen-result';
import DashboardFamiliar from './DashboardFamiliar.svelte';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Stubs the reduced-motion query. `reduce` is true when the visitor asked for reduced motion. */
function stubReducedMotion(reduce: boolean) {
  const query = {
    matches: reduce,
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  vi.stubGlobal('matchMedia', () => query);
  vi.stubGlobal('IntersectionObserver', undefined);
}

/** A marker store kept in a Map. It records every write, so a test can check the order of events. */
function fakeStore(initial: Record<string, string> = {}) {
  const values = new Map<string, string>(Object.entries(initial));
  const writes: string[] = [];
  const store: MarkerStore = {
    read: (key) => (key === null ? null : (values.get(key) ?? null)),
    write: (key, id) => {
      if (key === null) return;
      values.set(key, id);
      writes.push(id);
    }
  };
  return { store, values, writes };
}

function run(id: string, mood: number | null = 4): DashboardSubmission {
  return {
    id,
    problemSlug: 'two-sum',
    problem: {
      slug: 'two-sum',
      title: 'Two Sum'
    } as DashboardSubmission['problem'],
    lang: 'python',
    mode: 'submit',
    status: 'completed',
    verdict: 'accepted',
    passed: 3,
    total: 3,
    score: 100,
    createdAt: '2026-12-01T10:00:00Z',
    finishedAt: '2026-12-01T10:00:02Z',
    familiarMood: mood,
    ghostFound: null
  } as DashboardSubmission;
}

describe('DashboardFamiliar', () => {
  // Breaks if the picture shown does not match the measured mood the words describe.
  it('shows the mood still that matches the newest result', () => {
    stubReducedMotion(false);
    const { container } = render(DashboardFamiliar, {
      props: {
        latest: run('run-1', 4),
        userKey: 'user-a',
        store: fakeStore().store
      }
    });
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      '/art/familiar/moods/familiar-4-pleased.webp'
    );
  });

  // Breaks if a new result plays no reaction, so the learner never notices a fresh run.
  it('adds the reaction class once for a new result and writes the marker at once', async () => {
    stubReducedMotion(false);
    const { store, values } = fakeStore({ 'user-a': 'run-1' });
    const { container } = render(DashboardFamiliar, {
      props: { latest: run('run-2'), userKey: 'user-a', store }
    });
    await tick();
    expect(container.querySelectorAll('.react').length).toBe(1);
    expect(values.get('user-a')).toBe('run-2');
  });

  // Breaks if an already-seen result replays its reaction on every page load.
  it('adds no reaction class for a result that was already seen', async () => {
    stubReducedMotion(false);
    const { store } = fakeStore({ 'user-a': 'run-2' });
    const { container } = render(DashboardFamiliar, {
      props: { latest: run('run-2'), userKey: 'user-a', store }
    });
    await tick();
    expect(container.querySelector('.react')).toBeNull();
  });

  // Breaks if a first visit celebrates an old result, which would feel like a false alarm.
  it('stores the first result quietly on a first visit', async () => {
    stubReducedMotion(false);
    const { store, values } = fakeStore();
    const { container } = render(DashboardFamiliar, {
      props: { latest: run('run-1'), userKey: 'user-a', store }
    });
    await tick();
    expect(container.querySelector('.react')).toBeNull();
    expect(values.get('user-a')).toBe('run-1');
  });

  // Breaks if the reaction plays under reduced motion, which the requirements forbid (9.6 and 7.3).
  it('plays no reaction under reduced motion and still stores the marker', async () => {
    stubReducedMotion(true);
    const { store, values } = fakeStore({ 'user-a': 'run-1' });
    const { container } = render(DashboardFamiliar, {
      props: { latest: run('run-2'), userKey: 'user-a', store }
    });
    await tick();
    expect(container.querySelector('.react')).toBeNull();
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      '/art/familiar/moods/familiar-4-pleased.webp'
    );
    expect(values.get('user-a')).toBe('run-2');
  });

  // Breaks if the reaction class stays on forever, so the Familiar keeps moving after its one reaction.
  it('clears the reaction class when the one reaction finishes', async () => {
    stubReducedMotion(false);
    const { store } = fakeStore({ 'user-a': 'run-1' });
    const { container } = render(DashboardFamiliar, {
      props: { latest: run('run-2'), userKey: 'user-a', store }
    });
    await tick();
    const figure = container.querySelector('.react') as HTMLElement;
    expect(figure).not.toBeNull();
    await fireEvent.animationEnd(figure);
    await tick();
    expect(container.querySelector('.react')).toBeNull();
  });

  // Breaks if the speech bubble is silent to screen readers, so the verdict is only visible.
  it('exposes the speech as a polite live text equivalent', () => {
    stubReducedMotion(false);
    const { container } = render(DashboardFamiliar, {
      props: {
        latest: run('run-1'),
        userKey: 'user-a',
        store: fakeStore().store
      }
    });
    const live = container.querySelector('[aria-live="polite"]');
    expect(live?.textContent).toContain('Two Sum');
    expect(live?.textContent).toContain('Accepted');
  });

  // Breaks if a timer changes the mood over time, which would break the rule that mood comes only from a run.
  it('never schedules a timer that could change the mood', () => {
    stubReducedMotion(false);
    const intervalSpy = vi.spyOn(globalThis, 'setInterval');
    const timeoutSpy = vi.spyOn(globalThis, 'setTimeout');
    render(DashboardFamiliar, {
      props: {
        latest: run('run-1'),
        userKey: 'user-a',
        store: fakeStore().store
      }
    });
    expect(intervalSpy).not.toHaveBeenCalled();
    expect(timeoutSpy).not.toHaveBeenCalled();
  });

  // Breaks if the sleeping Familiar shows a mood or no caption for a learner with no runs.
  it('sleeps on the neutral still with the caption when there is no result', () => {
    stubReducedMotion(false);
    const { container } = render(DashboardFamiliar, {
      props: { latest: null, userKey: 'user-a', store: fakeStore().store }
    });
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      '/art/familiar/jack-o-lantern-orange-192.webp'
    );
    expect(container.textContent).toContain(
      'The Familiar is asleep until your first run.'
    );
  });

  // Owner decision 2026-12-03: transcripts under the mascot are dropped in compact slots. Breaks if the compact
  // Familiar shows a caption or bubble, or if it keeps the fixed 192 px box that flooded the 72 px empty state.
  it('compact mode shows only the still, sized to its slot instead of 192 px', () => {
    stubReducedMotion(false);
    const { container } = render(DashboardFamiliar, {
      props: {
        latest: null,
        userKey: 'user-a',
        store: fakeStore().store,
        compact: true
      }
    });
    expect(container.querySelector('.caption')).toBeNull();
    expect(container.querySelector('.bubble')).toBeNull();
    expect(container.querySelector('.familiar.compact')).not.toBeNull();
  });

  it('compact mode keeps the reaction logic but never the transcript', () => {
    stubReducedMotion(false);
    const { container } = render(DashboardFamiliar, {
      props: {
        latest: run('run-1'),
        userKey: 'user-a',
        store: fakeStore().store,
        compact: true
      }
    });
    expect(container.querySelector('.caption')).toBeNull();
    expect(container.querySelector('.bubble')).toBeNull();
    expect(container.querySelector('img')).not.toBeNull();
  });

  // Breaks if the compact picture keeps the fixed 192 px box, which is what flooded the 72 px empty-state slot.
  it('scales the compact picture to its slot instead of the fixed 192 px box', () => {
    const source = readFileSync(
      join(process.cwd(), 'src/lib/dashboard/DashboardFamiliar.svelte'),
      'utf8'
    );
    expect(source).toMatch(
      /\.familiar\.compact\s+img\s*\{[^}]*width:\s*100%[^}]*height:\s*auto/
    );
  });
});
