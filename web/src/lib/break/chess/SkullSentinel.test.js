import { readFileSync } from 'node:fs';
import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import SkullSentinel from './SkullSentinel.svelte';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const skullSource = readFileSync(
  resolve(here, './SkullSentinel.svelte'),
  'utf8'
);

afterEach(cleanup);

describe('SkullSentinel', () => {
  it('renders the approved raster skull art, not drawn geometry', () => {
    const { container } = render(SkullSentinel, {
      props: { state: 'watching' }
    });
    const root = container.querySelector('.skull-sentinel');
    const img = root?.querySelector('img');
    expect(root).toBeTruthy();
    // test-change: BRK-2 (the pupils are an SVG overlay; the raster skull stays)
    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(1);
    expect(svgs[0].classList.contains('skull-pupils')).toBe(true);
    expect(img).toBeTruthy();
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

  it('moves the right pupil right when the look points far right', () => {
    const { container } = render(SkullSentinel, {
      props: { state: 'watching', look: { x: 1, y: 0.7 } }
    });
    const rest = render(SkullSentinel, { props: { state: 'watching' } });
    const movedCx = Number(
      container.querySelector('circle.pupil-right')?.getAttribute('cx')
    );
    const restCx = Number(
      rest.container.querySelector('circle.pupil-right')?.getAttribute('cx')
    );
    expect(movedCx).toBeGreaterThan(restCx);
  });

  it('sets data-motion from the motion prop', () => {
    const { container } = render(SkullSentinel, { props: { motion: 'off' } });
    expect(
      container.querySelector('.skull-sentinel')?.getAttribute('data-motion')
    ).toBe('off');
  });

  it('holds the idle head at a constant -16deg downward pitch', () => {
    const idle = skullSource.match(/\.skull-img \{[\s\S]*?\}/);
    expect(idle?.[0]).toContain('rotateX(-16deg)');
    expect(idle?.[0]).toContain('animation: skull-sway');
  });

  it('keeps the thinking scan with a pitch between -16 and -18 degrees', () => {
    const start = skullSource.indexOf('@keyframes skull-scan');
    const body = skullSource.slice(
      start,
      skullSource.indexOf('@keyframes', start + 5)
    );
    const pitches = [...body.matchAll(/rotateX\((-?\d+)deg\)/g)].map((m) =>
      Number(m[1])
    );
    expect(pitches.length).toBeGreaterThan(0);
    for (const pitch of pitches) {
      expect(pitch).toBeGreaterThanOrEqual(-18);
      expect(pitch).toBeLessThanOrEqual(-16);
    }
    expect(skullSource).toContain('animation: skull-scan 2.7s');
  });
});
