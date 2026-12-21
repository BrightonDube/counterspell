// dashboard-grimoire-v3 T23: the floating wraith (Requirements 6.3, 5.5, 5.6, 8.2). The CSS is read from disk, because
// Vitest returns stylesheet imports as an empty string.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import Wraith from './Wraith.svelte';

afterEach(() => cleanup());

const css = readFileSync(
  join(process.cwd(), 'src/lib/scene/wraith.css'),
  'utf8'
);

describe('wraith.css', () => {
  it('floats on an 8 second ease-in-out loop', () => {
    expect(css).toMatch(
      /\.wraith\s*\{[^}]*animation:\s*wraith-float 8s ease-in-out infinite;/
    );
  });

  it('travels vertically between 6 and 10 pixels', () => {
    const keyframes =
      /@keyframes wraith-float\s*\{([\s\S]*?)\}\s*\}/.exec(css)?.[1] ?? '';
    const offsets = [
      ...keyframes.matchAll(/translateY\((-?\d+(?:\.\d+)?)px\)/g)
    ].map((m) => Math.abs(Number(m[1])));
    expect(offsets.length).toBeGreaterThan(0);
    for (const offset of offsets) {
      expect(offset).toBeGreaterThanOrEqual(6);
      expect(offset).toBeLessThanOrEqual(10);
    }
  });

  it('pauses the float when data-motion is off', () => {
    expect(css).toMatch(
      /\.wraith\[data-motion="off"\][^{]*\{[^}]*animation-play-state:\s*paused;/
    );
  });
});

describe('Wraith component', () => {
  it('shows the pale wraith by default, from the creatures folder', () => {
    const { container } = render(Wraith);
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('/art/creatures/wraith-pale.webp');
  });

  it('selects the green wraith from the name prop', () => {
    const { container } = render(Wraith, { props: { name: 'wraith-green' } });
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      '/art/creatures/wraith-green.webp'
    );
  });

  it('reserves its box with the intrinsic 432 by 576 size and loads lazily', () => {
    const { container } = render(Wraith);
    const img = container.querySelector('img');
    expect(img?.getAttribute('width')).toBe('432');
    expect(img?.getAttribute('height')).toBe('576');
    expect(img?.getAttribute('loading')).toBe('lazy');
  });

  it('is decorative', () => {
    const { container } = render(Wraith);
    const img = container.querySelector('img');
    expect(img?.getAttribute('alt')).toBe('');
    expect(img?.getAttribute('aria-hidden')).toBe('true');
  });

  it('exposes the motion state for the CSS gate', () => {
    const { container } = render(Wraith);
    expect(
      container.querySelector('.wraith')?.getAttribute('data-motion')
    ).toBe('on');
  });
});
