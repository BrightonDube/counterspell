// dashboard-grimoire-v3 T60-T61 (Requirements 15.4-15.7, 16.3, 3.7, 18.1-18.4). Expected strings come from the spec.
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GrimoireList from './GrimoireList.svelte';
import type { SchoolGroup } from './catalogue-view';
import type { CatalogueProblem } from '../catalogue/types';

afterEach(() => cleanup());

function row(
  slug: string,
  status: CatalogueProblem['status'],
  difficulty: CatalogueProblem['difficulty']
): CatalogueProblem {
  return {
    slug,
    title: `Title ${slug}`,
    difficulty,
    track: { slug: 'arrays', name: 'Arrays' },
    concepts: [{ slug: 'hash-maps', name: 'Hash maps' }],
    status
  };
}

const groups: SchoolGroup[] = [
  {
    slug: 'arrays',
    name: 'Arrays',
    solved: 1,
    total: 3,
    rows: [
      row('max-window', 'unattempted', 'hard'),
      row('two-sum', 'solved', 'easy'),
      row('merge', 'attempted', 'medium')
    ]
  }
];

describe('GrimoireList school headers', () => {
  it('shows each school as a disclosure button with solved over total and a labelled mini bar', async () => {
    const onToggle = vi.fn();
    render(GrimoireList, {
      props: { groups, expanded: new Set(['arrays']), onToggle }
    });
    const head = screen.getByRole('button', { name: /Arrays/ });
    expect(head.getAttribute('aria-expanded')).toBe('true');
    expect(head.textContent).toContain('1 / 3');
    expect(screen.getByRole('img', { name: '1 of 3 solved' })).toBeTruthy();
    await fireEvent.click(head);
    expect(onToggle).toHaveBeenCalledWith('arrays');
  });

  it('hides the rows of a collapsed school', () => {
    render(GrimoireList, {
      props: { groups, expanded: new Set<string>(), onToggle: () => {} }
    });
    expect(
      screen
        .getByRole('button', { name: /Arrays/ })
        .getAttribute('aria-expanded')
    ).toBe('false');
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });
});

describe('GrimoireList rows', () => {
  it('renders each problem as one link to its spell, with the title and topic chips', () => {
    render(GrimoireList, {
      props: { groups, expanded: new Set(['arrays']), onToggle: () => {} }
    });
    const links = screen.getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/problems/max-window',
      '/problems/two-sum',
      '/problems/merge'
    ]);
    expect(links[0].textContent).toContain('Title max-window');
    expect(links[0].textContent).toContain('Hash maps');
  });

  it('keeps each row to one tab stop by making no interactive children', () => {
    render(GrimoireList, {
      props: { groups, expanded: new Set(['arrays']), onToggle: () => {} }
    });
    for (const link of screen.getAllByRole('link')) {
      expect(link.querySelector('button, a, input, select')).toBeNull();
    }
  });

  it('shows the difficulty label with a shape marker, not colour alone', () => {
    const { container } = render(GrimoireList, {
      props: { groups, expanded: new Set(['arrays']), onToggle: () => {} }
    });
    expect(screen.getByText('Hard')).toBeTruthy();
    expect(
      container.querySelector('[data-difficulty="hard"] svg path')
    ).not.toBeNull();
    expect(
      container.querySelector('[data-difficulty="easy"] svg circle')
    ).not.toBeNull();
    expect(
      container.querySelector('[data-difficulty="medium"] svg path')
    ).not.toBeNull();
  });

  it('states that rows are sorted unsolved first', () => {
    render(GrimoireList, {
      props: { groups, expanded: new Set(['arrays']), onToggle: () => {} }
    });
    expect(screen.getByText('Sorted: unsolved first')).toBeTruthy();
  });
});

describe('GrimoireList states (T61)', () => {
  it('shows skeleton rows while the catalogue loads', () => {
    const { container } = render(GrimoireList, {
      props: {
        groups: [],
        expanded: new Set<string>(),
        onToggle: () => {},
        phase: 'loading'
      }
    });
    expect(container.querySelectorAll('.skeleton-box')).toHaveLength(4);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('shows a plain-text error and repeats the request on Try again', async () => {
    const onRetry = vi.fn();
    render(GrimoireList, {
      props: {
        groups: [],
        expanded: new Set<string>(),
        onToggle: () => {},
        phase: 'error',
        onRetry
      }
    });
    expect(
      screen.getByText('The catalogue could not load. Try again shortly.')
    ).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('shows the empty grimoire and a Clear filters action when no spell matches', async () => {
    const onClearFilters = vi.fn();
    render(GrimoireList, {
      props: {
        groups: [],
        expanded: new Set<string>(),
        onToggle: () => {},
        emptyKind: 'no-matches',
        onClearFilters
      }
    });
    expect(screen.getByText('No spells match these filters')).toBeTruthy();
    await fireEvent.click(
      screen.getByRole('button', { name: 'Clear filters' })
    );
    expect(onClearFilters).toHaveBeenCalledOnce();
  });

  it('says no spells are published yet when the published list is empty', () => {
    render(GrimoireList, {
      props: {
        groups: [],
        expanded: new Set<string>(),
        onToggle: () => {},
        emptyKind: 'none-published'
      }
    });
    expect(screen.getByText('No spells are published yet')).toBeTruthy();
  });
});
