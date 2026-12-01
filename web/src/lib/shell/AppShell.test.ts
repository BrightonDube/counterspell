import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AppShell from './AppShell.svelte';

vi.mock('$app/state', () => ({
  page: { url: new URL('https://counterspel.online/dashboard') }
}));

describe('AppShell', () => {
  afterEach(() => cleanup());

  // Breaks if the costume mark is missing, stops being decorative, or replaces the real nav.
  it('shows a decorative skull beside the wordmark without changing navigation', () => {
    const { container } = render(AppShell);

    const home = screen.getByRole('link', { name: 'Counterspell' });
    expect(home.getAttribute('href')).toBe('/dashboard');
    expect(home.querySelector('img')).toBeNull();

    const skull = container.querySelector<HTMLImageElement>(
      'img[data-testid="nav-creature"]'
    );
    expect(skull).not.toBeNull();
    expect(skull?.getAttribute('src')).toBe(
      '/art/creatures/skull-green-eyes.webp'
    );
    expect(skull?.getAttribute('alt')).toBe('');
    expect(skull?.getAttribute('width')).toBe('32');
    expect(skull?.getAttribute('height')).toBe('32');
    expect(skull?.getAttribute('aria-hidden')).toBe('true');

    for (const name of ['Problems', 'Break room', 'Settings']) {
      expect(screen.getByRole('link', { name })).toBeTruthy();
    }
  });

  // Breaks if the shell hard-codes the Steel Night background instead of using the semantic token (DR-7).
  it('derives the background scrim from semantic palette tokens', () => {
    const source = readFileSync(
      resolve(import.meta.dirname, 'AppShell.svelte'),
      'utf8'
    );
    expect(source).not.toContain('rgba(8, 13, 14');
    expect(source).toContain('color-mix(in oklab, var(--bg)');
  });

  // Breaks if the dashboard-wide shell cannot widen only the consuming page or the artwork stays visually loud (DR-1/DR-7).
  it('supports a wide content variant while keeping the background subtle and fixed', () => {
    const { container } = render(AppShell, { props: { wide: true } });

    const content = container.querySelector('main > div:last-of-type');
    expect(content?.className).toContain('max-w-[75rem]');
    const headerInner = container.querySelector('header > div');
    expect(headerInner?.className).toContain('max-w-[75rem]');
    const artwork = container.querySelector('img[src*="moon-graveyard"]');
    expect(artwork?.className).toContain('fixed');
    expect(artwork?.className).toContain('opacity-20');
  });
});
