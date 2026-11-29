import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import SkullSentinel from './SkullSentinel.svelte';

afterEach(cleanup);

describe('SkullSentinel', () => {
  it('renders the approved raster skull art, not drawn geometry', () => {
    const { container } = render(SkullSentinel, {
      props: { state: 'watching' }
    });
    const root = container.querySelector('.skull-sentinel');
    const img = root?.querySelector('img');
    expect(root).toBeTruthy();
    expect(container.querySelector('svg')).toBeNull();
    expect(img?.getAttribute('src')).toBe(
      '/art/creatures/skull-green-eyes.webp'
    );
    expect(root?.getAttribute('data-state')).toBe('watching');
  });

  it('swaps to blood-red eyes only when the bot wins', () => {
    const { container } = render(SkullSentinel, {
      props: { state: 'victorious' }
    });
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      '/art/creatures/skull-blood-eyes.webp'
    );
  });

  it('keeps green eyes for every non-victory state including defeat', () => {
    /** @type {Array<'defeated' | 'draw' | 'thinking' | 'capture' | 'check'>} */
    const nonVictoryStates = [
      'defeated',
      'draw',
      'thinking',
      'capture',
      'check'
    ];
    for (const state of nonVictoryStates) {
      const { container, unmount } = render(SkullSentinel, {
        props: { state }
      });
      expect(container.querySelector('img')?.getAttribute('src'), state).toBe(
        '/art/creatures/skull-green-eyes.webp'
      );
      unmount();
    }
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
      const root = container.querySelector('.skull-sentinel');
      expect(root?.getAttribute('data-state')).toBe(state);
      expect(root?.classList.contains(`skull-${state}`)).toBe(true);
      unmount();
    }
  });

  it('points its gaze through a clamped CSS custom property', () => {
    const { container } = render(SkullSentinel, {
      props: { state: 'watching', gaze: 0.5 }
    });
    const track = container.querySelector('.skull-track');
    expect(track?.getAttribute('style')).toContain('--gaze: 0.5');

    const { container: wild } = render(SkullSentinel, {
      props: { state: 'watching', gaze: 9 }
    });
    expect(wild.querySelector('.skull-track')?.getAttribute('style')).toContain(
      '--gaze: 1;'
    );
  });

  it('supports the large variant used by the result overlay', () => {
    const { container } = render(SkullSentinel, {
      props: { state: 'victorious', large: true }
    });
    expect(
      container
        .querySelector('.skull-sentinel')
        ?.classList.contains('skull-large')
    ).toBe(true);
  });

  it('marks the decorative opponent inaccessible to assistive technology', () => {
    const { container } = render(SkullSentinel);
    const root = container.querySelector('.skull-sentinel');
    const img = container.querySelector('img');
    expect(root?.getAttribute('aria-hidden')).toBe('true');
    expect(img?.getAttribute('alt')).toBe('');
  });
});
