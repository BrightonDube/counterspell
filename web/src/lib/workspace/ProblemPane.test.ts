import { describe, expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import ProblemPane from './ProblemPane.svelte';
import SpellTab from './SpellTab.svelte';
import type { ProblemDetail } from '../api/types';

// Fixture: a labelled test problem, not a real run result.
const problem: ProblemDetail = {
  slug: 'two-sum',
  title: 'Two Sum',
  track: { slug: 'arrays', name: 'Crypt of Arrays' },
  concepts: [{ slug: 'hash-maps', name: 'Hash maps' }],
  difficulty: 'easy',
  statementMarkdown:
    '## Task\n\nFind two indices.\n\n## Constraints\n\n- 2 <= n\n\n## Examples\n\nold example',
  constraints: ['2 <= n'],
  signature: {
    functionName: 'two_sum',
    parameters: [
      { name: 'nums', type: 'list<int>' },
      { name: 'target', type: 'int' }
    ],
    returnType: 'list<int>'
  },
  samples: [{ input: { nums: [2, 7], target: 9 }, expected: [0, 1] }],
  starters: {},
  enabledLanguages: ['python']
};

const noop = createRawSnippet(() => ({ render: () => '<p>hints body</p>' }));
const noopSubs = createRawSnippet(() => ({
  render: () => '<p>submissions body</p>'
}));

// Requirements 5.3, 8.1, 8.2, 8.3, 8.4, 8.7, 4.8, 27.1, 3.2 (workspace-v3 T38).
describe('ProblemPane', () => {
  it('selects the Spell tab on load and shows the statement', () => {
    const view = render(ProblemPane, {
      props: { problem, hints: noop, submissions: noopSubs }
    });
    const spell = view.getByRole('tab', { name: 'Spell' });
    expect(spell.getAttribute('aria-selected')).toBe('true');
    expect(view.getByRole('heading', { level: 1 }).textContent).toContain(
      'Two Sum'
    );
  });

  it('moves between tabs with the arrow, Home and End keys, with one tab stop', async () => {
    const view = render(ProblemPane, {
      props: { problem, hints: noop, submissions: noopSubs }
    });
    const tablist = view.getByRole('tablist');
    await fireEvent.keyDown(tablist, { key: 'ArrowRight' });
    expect(
      view.getByRole('tab', { name: 'Hints' }).getAttribute('aria-selected')
    ).toBe('true');
    expect(
      view.getByRole('tab', { name: 'Hints' }).getAttribute('tabindex')
    ).toBe('0');
    expect(
      view.getByRole('tab', { name: 'Spell' }).getAttribute('tabindex')
    ).toBe('-1');
    await fireEvent.keyDown(tablist, { key: 'End' });
    expect(
      view
        .getByRole('tab', { name: 'Submissions' })
        .getAttribute('aria-selected')
    ).toBe('true');
    await fireEvent.keyDown(tablist, { key: 'Home' });
    expect(
      view.getByRole('tab', { name: 'Spell' }).getAttribute('aria-selected')
    ).toBe('true');
    await fireEvent.keyDown(tablist, { key: 'ArrowLeft' });
    expect(
      view
        .getByRole('tab', { name: 'Submissions' })
        .getAttribute('aria-selected')
    ).toBe('true');
  });

  it('renders the hints snippet when the Hints tab is chosen', async () => {
    const view = render(ProblemPane, {
      props: { problem, hints: noop, submissions: noopSubs }
    });
    await fireEvent.click(view.getByRole('tab', { name: 'Hints' }));
    expect(view.getByText('hints body')).toBeTruthy();
  });
});

describe('SpellTab', () => {
  it('shows the constraints heading once and the samples as fn(args) → expected', () => {
    const view = render(SpellTab, { props: { problem } });
    const headings = view.getAllByRole('heading', { name: 'Constraints' });
    expect(headings.length).toBe(1);
    const sample =
      view.container.querySelector('.samples code')?.textContent ?? '';
    expect(sample.startsWith('two_sum(')).toBe(true);
    expect(sample).toContain('→');
    expect(sample).toContain('[0,1]');
  });

  it('renders statement markup as text and creates no element', () => {
    const hostile: ProblemDetail = {
      ...problem,
      statementMarkdown: 'Find <img src=x onerror="alert(1)"> now.'
    };
    const view = render(SpellTab, { props: { problem: hostile } });
    expect(view.container.querySelector('img')).toBeNull();
    expect(view.container.textContent).toContain('<img src=x');
  });

  it('shows the difficulty as text next to a shape', () => {
    const view = render(SpellTab, { props: { problem } });
    expect(view.container.querySelector('.difficulty')?.textContent).toContain(
      'easy'
    );
  });
});

describe('SpellTab inline code', () => {
  const bt = String.fromCharCode(96);
  const code = (text: string) => bt + text + bt;

  // Breaks if Constraints show literal backticks instead of inline code (live bug, 12 Dec 2026).
  it('renders backticked constraint text as code elements without literal backticks', () => {
    const view = render(SpellTab, {
      props: {
        problem: {
          ...problem,
          constraints: [
            code('1 <= len(rotated) <= 40'),
            '0 <= ' + code('rotated[i]') + ' <= 99'
          ]
        }
      }
    });
    const section = view.container.querySelector(
      'section[aria-labelledby="constraints-heading"]'
    );
    const items = Array.from(section?.querySelectorAll('li') ?? []);
    expect(items).toHaveLength(2);
    expect(items[0].querySelector('code')?.textContent).toBe(
      '1 <= len(rotated) <= 40'
    );
    expect(items[1].querySelector('code')?.textContent).toBe('rotated[i]');
    expect(section?.textContent).not.toContain(bt);
  });

  // Breaks if statement list items (Input, Notes) drop inline code styling.
  it('renders backticked text in statement list items as code elements', () => {
    const view = render(SpellTab, {
      props: {
        problem: {
          ...problem,
          statementMarkdown:
            '## Input\n\n- ' +
            code('rotated') +
            ' (list of integers): the rotated list.\n\n## Output\n\nReturn it.'
        }
      }
    });
    const codes = Array.from(view.container.querySelectorAll('li code')).map(
      (el) => el.textContent
    );
    expect(codes).toContain('rotated');
    expect(view.container.textContent).not.toContain(bt);
  });

  // Breaks if markup inside a backticked constraint becomes an element (XSS).
  it('renders markup inside constraint backticks as text', () => {
    const hostile = '<img src=x onerror="alert(1)">';
    const view = render(SpellTab, {
      props: {
        problem: {
          ...problem,
          constraints: [code(hostile) + ' and <script>alert(2)</script>']
        }
      }
    });
    const section = view.container.querySelector(
      'section[aria-labelledby="constraints-heading"]'
    );
    expect(section?.querySelector('img')).toBeNull();
    expect(section?.querySelector('script')).toBeNull();
    expect(section?.querySelector('code')?.textContent).toBe(hostile);
    expect(section?.textContent).toContain('<script>alert(2)</script>');
  });
});
