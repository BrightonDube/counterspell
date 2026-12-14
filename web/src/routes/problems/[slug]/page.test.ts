import { render, screen, within } from '@testing-library/svelte';
import { expect, it, vi } from 'vitest';
import WorkspacePage from './+page.svelte';

vi.mock('$app/state', () => ({
  page: {
    params: { slug: 'ember-index' },
    url: new URL('https://counterspel.online/problems/ember-index')
  }
}));

it('provides app navigation while the problem loads', () => {
  render(WorkspacePage, {
    props: {
      params: { slug: 'ember-index' },
      data: { pending: new Promise<never>(() => {}) }
    }
  });

  expect(
    screen.getByRole('link', { name: 'Counterspell' }).getAttribute('href')
  ).toBe('/dashboard');

  const nav = within(screen.getByRole('navigation', { name: 'App' }));
  for (const [name, href] of [
    ['Problems', '/problems'],
    ['Break room', '/break'],
    ['Settings', '/settings/account']
  ]) {
    expect(nav.getByRole('link', { name }).getAttribute('href')).toBe(href);
  }
});
