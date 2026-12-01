// Route composition tests for the submissions history shell width (dashboard-redesign DR-1/DR-7).
import { cleanup, render } from '@testing-library/svelte';
import { afterEach, expect, it } from 'vitest';
import HistoryPage from './+page.svelte';

afterEach(() => cleanup());

// Breaks if the history route reuses the dashboard-only wide shell contrary to the fixed design decision.
it('keeps submission history on the normal signed-in content width', () => {
  const { container } = render(HistoryPage);
  const content = container.querySelector('main > div.relative');
  expect(content?.className).toContain('max-w-5xl');
  expect(content?.className).not.toContain('max-w-[75rem]');
});
