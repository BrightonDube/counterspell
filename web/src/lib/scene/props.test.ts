// dashboard-grimoire-v3 T24: the lantern sway and the candle glow (Requirements 6.5, 6.6). The CSS is read from disk, and
// the component is rendered for its art and motion gate.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import Lantern from './Lantern.svelte';

afterEach(() => cleanup());

const css = readFileSync(
  join(process.cwd(), 'src/lib/scene/props.css'),
  'utf8'
);

/** The body of a keyframes block, for example `lantern-sway`. */
function keyframesOf(name: string): string {
  // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp -- name is a fixed keyframe name in this test
  const match = new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\}\\s*\\}`).exec(
    css
  );
  if (!match) throw new Error(`no keyframes ${name}`);
  return match[1];
}

describe('props.css', () => {
  it('sways the lantern over 6 seconds', () => {
    expect(css).toMatch(
      /\.lantern\s*\.lantern-body\s*\{[^}]*lantern-sway 6s ease-in-out infinite;/
    );
  });

  it('rotates the lantern by at most plus or minus 2 degrees', () => {
    const angles = [
      ...keyframesOf('lantern-sway').matchAll(/rotate\((-?\d+(?:\.\d+)?)deg\)/g)
    ].map((m) => Math.abs(Number(m[1])));
    expect(angles.length).toBeGreaterThan(0);
    expect(Math.max(...angles)).toBeLessThanOrEqual(2);
    expect(Math.max(...angles)).toBeGreaterThan(0);
  });

  it('varies the candle glow opacity over 4 seconds', () => {
    expect(css).toMatch(
      /\.candle-glow\s*\{[^}]*candle-glow 4s ease-in-out infinite;/
    );
    const opacities = [
      ...keyframesOf('candle-glow').matchAll(/opacity:\s*(\d+(?:\.\d+)?)/g)
    ].map((m) => Number(m[1]));
    expect(new Set(opacities).size).toBeGreaterThan(1);
  });

  it('animates only transform and opacity', () => {
    for (const name of ['lantern-sway', 'candle-glow']) {
      const body = keyframesOf(name);
      const properties = [...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]);
      for (const property of properties) {
        expect(
          ['transform', 'opacity'],
          `${name} animates ${property}`
        ).toContain(property);
      }
    }
  });

  it('pauses the lantern and the glow when data-motion is off', () => {
    expect(css).toMatch(
      /\.lantern\[data-motion="off"\][^{]*\{[^}]*animation-play-state:\s*paused;/
    );
  });
});

describe('Lantern component', () => {
  it('renders the lantern art with decorative attributes', () => {
    const { container } = render(Lantern);
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe(
      '/art/objects/lantern-corpse-light.webp'
    );
    expect(img?.getAttribute('width')).toBe('512');
    expect(img?.getAttribute('height')).toBe('512');
    expect(img?.getAttribute('alt')).toBe('');
    expect(img?.getAttribute('aria-hidden')).toBe('true');
  });

  it('includes the candle glow inside the lantern', () => {
    const { container } = render(Lantern);
    expect(container.querySelector('.lantern .candle-glow')).not.toBeNull();
  });

  it('exposes the motion state for the CSS gate', () => {
    const { container } = render(Lantern);
    expect(
      container.querySelector('.lantern')?.getAttribute('data-motion')
    ).toBe('on');
  });
});
