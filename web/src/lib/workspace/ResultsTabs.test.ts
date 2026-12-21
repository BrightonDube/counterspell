import { afterEach, describe, expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import ResultsTabs from './ResultsTabs.svelte';

const tests = createRawSnippet(() => ({ render: () => '<p>tests body</p>' }));
const consoleBody = createRawSnippet(() => ({
  render: () => '<p>console body</p>'
}));
const efficiency = createRawSnippet(() => ({
  render: () => '<p>efficiency body</p>'
}));

// Requirements 15.1, 16.2, 18.1, 19.1 (workspace-v3 T44, T46).
describe('ResultsTabs', () => {
  afterEach(cleanup);

  it('selects Test results on load', () => {
    const view = render(ResultsTabs, {
      props: { tests, consoleBody, efficiency }
    });
    expect(
      view
        .getByRole('tab', { name: 'Test results' })
        .getAttribute('aria-selected')
    ).toBe('true');
    expect(view.getByText('tests body')).toBeTruthy();
  });

  it('shows the console count as text', () => {
    const view = render(ResultsTabs, {
      props: { consoleCount: 4, tests, consoleBody, efficiency }
    });
    const console = view.getByRole('tab', { name: /Console/ });
    expect(console.textContent).toContain('4');
  });

  it('moves to the Efficiency tab with the arrow keys', async () => {
    const view = render(ResultsTabs, {
      props: { tests, consoleBody, efficiency }
    });
    await fireEvent.keyDown(view.getByRole('tablist'), { key: 'End' });
    expect(
      view
        .getByRole('tab', { name: 'Efficiency' })
        .getAttribute('aria-selected')
    ).toBe('true');
    expect(view.getByText('efficiency body')).toBeTruthy();
  });

  it('selects the Console tab when the outcome forces it', async () => {
    const view = render(ResultsTabs, {
      props: { forceTab: 'console', tests, consoleBody, efficiency }
    });
    await waitFor(() =>
      expect(
        view.getByRole('tab', { name: /Console/ }).getAttribute('aria-selected')
      ).toBe('true')
    );
    expect(view.getByText('console body')).toBeTruthy();
  });
});
