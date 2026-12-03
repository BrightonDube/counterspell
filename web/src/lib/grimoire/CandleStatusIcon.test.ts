// dashboard-grimoire-v3 T53-T54 component tests (Requirements 16.1-16.5, 6.10, 3.7).
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import CandleStatusIcon from './CandleStatusIcon.svelte';

afterEach(() => cleanup());

function shapes(container: HTMLElement): string[] {
  return [...container.querySelectorAll('[data-shape]')].map(
    (el) => el.getAttribute('data-shape') ?? ''
  );
}

describe('CandleStatusIcon shapes', () => {
  it('draws the unlit candle with no flame and no smoke for a not-attempted problem', () => {
    const { container } = render(CandleStatusIcon, {
      props: { status: 'unattempted' }
    });
    expect(shapes(container)).toEqual(['stick', 'wick']);
    expect(screen.getByRole('img', { name: 'Not attempted' })).toBeTruthy();
  });

  it('adds a smoke wisp for an attempted problem', () => {
    const { container } = render(CandleStatusIcon, {
      props: { status: 'attempted' }
    });
    expect(shapes(container)).toEqual(['stick', 'wick', 'wisp']);
    expect(screen.getByRole('img', { name: 'Attempted' })).toBeTruthy();
  });

  it('draws a teardrop flame in the success colour for a solved problem', () => {
    const { container } = render(CandleStatusIcon, {
      props: { status: 'solved' }
    });
    expect(shapes(container)).toEqual(['stick', 'wick', 'flame', 'core']);
    const flame = container.querySelector('[data-shape="flame"]');
    expect(flame?.getAttribute('fill')).toBe('var(--success)');
    expect(screen.getByRole('img', { name: 'Solved' })).toBeTruthy();
  });

  it('uses the sign-in label and the unlit shape for an anonymous caller', () => {
    const { container } = render(CandleStatusIcon, { props: { status: null } });
    expect(shapes(container)).toEqual(['stick', 'wick']);
    expect(
      screen.getByRole('img', { name: 'Sign in to track progress' })
    ).toBeTruthy();
  });

  it('never draws lock, keyhole, chain or tombstone shapes', () => {
    for (const status of [
      'unattempted',
      'attempted',
      'solved',
      null
    ] as const) {
      const { container, unmount } = render(CandleStatusIcon, {
        props: { status }
      });
      for (const shape of shapes(container)) {
        expect(['stick', 'wick', 'wisp', 'flame', 'core']).toContain(shape);
      }
      unmount();
    }
  });
});

describe('CandleStatusIcon tooltip', () => {
  it('opens the same text on hover and closes when the pointer leaves', async () => {
    const { container } = render(CandleStatusIcon, {
      props: { status: 'solved' }
    });
    const host = container.querySelector('.candle-icon') as HTMLElement;
    expect(screen.queryByRole('tooltip')).toBeNull();
    await fireEvent.pointerEnter(host);
    expect(screen.getByRole('tooltip').textContent).toBe('Solved');
    await fireEvent.pointerLeave(host);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});

describe('CandleStatusIcon flicker (T54)', () => {
  it('runs the flicker only under hover or focus of the row, and never under reduced motion', () => {
    const css = readFileSync(
      join(process.cwd(), 'src/lib/grimoire/grimoire-row.css'),
      'utf8'
    );
    const media = css.indexOf('@media (prefers-reduced-motion: no-preference)');
    expect(media).toBeGreaterThan(-1);
    expect(css.indexOf('.row:hover .candle-flame')).toBeGreaterThan(media);
    expect(css.indexOf('.row:focus-visible .candle-flame')).toBeGreaterThan(
      media
    );
    expect(css).toContain('opacity: 0.85');
    expect(css).toContain('scaleY(0.96)');
  });

  it('applies no animation to the flame without hover or focus', () => {
    const { container } = render(CandleStatusIcon, {
      props: { status: 'solved' }
    });
    const flame = container.querySelector('.candle-flame');
    expect(flame).not.toBeNull();
    expect(flame?.getAttribute('style')).toBeNull();
    expect(flame?.getAttribute('class')).toBe('candle-flame');
  });
});
