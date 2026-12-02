// Route tests for the Grimoire page (dashboard-grimoire-v3 T13, requirements 1.2, 1.6, 18.4). `fetch` is
// replaced with a fake, so no test calls the network. Each test names the break it catches.
import { cleanup, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ProblemsPage from './+page.svelte';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const validRow = {
  slug: 'two-sum',
  title: 'Two Sum',
  difficulty: 'easy',
  track: { slug: 'arrays', name: 'Arrays' },
  concepts: [{ slug: 'hash-maps', name: 'Hash maps' }],
  status: 'solved'
};

function stubCatalogue(body: unknown): void {
  vi.stubGlobal(
    'fetch',
    async () =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      })
  );
}

describe('Grimoire page catalogue loading', () => {
  // Breaks if a malformed body renders rows with guessed values instead of the existing error text.
  it('shows only the error text when the catalogue body is malformed', async () => {
    stubCatalogue({ problems: [{ ...validRow, status: 'started' }] });

    const { container, findByText } = render(ProblemsPage);

    await findByText('The catalogue could not load. Try again shortly.');
    expect(container.querySelectorAll('a[href*="/problems/"]')).toHaveLength(0);
  });

  // Breaks if a valid catalogue body stops rendering the same rows the page showed before the typed client.
  it('renders the rows of a valid catalogue body', async () => {
    stubCatalogue({ problems: [validRow], total_published: 1 });

    const { findByText, container } = render(ProblemsPage);

    await findByText('Two Sum');
    await waitFor(() =>
      expect(
        container.querySelectorAll('a[href*="/problems/two-sum"]')
      ).toHaveLength(1)
    );
    expect(container.textContent).toContain('Arrays');
  });
});
