import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import SkullSentinel from './SkullSentinel.svelte';

afterEach(cleanup);

describe('SkullSentinel', () => {
  it('renders original layered SVG anatomy instead of raster art', () => {
    const { container } = render(SkullSentinel, {
      props: { state: 'watching' }
    });
    const svg = container.querySelector('svg.skull-sentinel');
    expect(svg).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
    expect(svg?.getAttribute('data-state')).toBe('watching');
    for (const part of [
      'cranium',
      'left-socket',
      'right-socket',
      'left-eye',
      'right-eye',
      'nose',
      'left-cheek',
      'right-cheek',
      'jaw',
      'teeth'
    ]) {
      expect(svg?.querySelector(`[data-part="${part}"]`)).toBeTruthy();
    }
    expect(
      svg?.querySelectorAll('[data-part="teeth"] path').length
    ).toBeGreaterThan(5);
  });

  it('keeps the head and pupils angled down toward the board', () => {
    const { container } = render(SkullSentinel, {
      props: { state: 'watching' }
    });
    const svg = container.querySelector('svg');
    const head = svg?.querySelector('[data-part="head"]');
    const pupils = svg?.querySelector('[data-part="pupils"]');
    expect(head?.getAttribute('transform')).toContain('rotate');
    expect(pupils?.getAttribute('transform')).toContain('translate');
    expect(
      svg?.querySelector('[data-part="left-pupil"]')?.getAttribute('cy')
    ).toBe('75');
  });

  it('exposes state classes for thinking, victory, defeat and draw reactions', () => {
    /** @type {Array<'thinking' | 'capture' | 'check' | 'victorious' | 'defeated' | 'draw'>} */
    const states = [
      'thinking',
      'capture',
      'check',
      'victorious',
      'defeated',
      'draw'
    ];
    for (const state of states) {
      const { container, unmount } = render(SkullSentinel, {
        props: { state }
      });
      const svg = container.querySelector('svg');
      expect(svg?.getAttribute('data-state')).toBe(state);
      expect(svg?.classList.contains(`skull-${state}`)).toBe(true);
      unmount();
    }
  });

  it('marks the decorative vector inaccessible to assistive technology', () => {
    const { container } = render(SkullSentinel);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('focusable')).toBe('false');
  });
});
