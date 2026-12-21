// Source checks for the Skull Sentinel motion budget. They read the component files as text,
// so a motion rule that is written in the CSS cannot drift without a test failing.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const skullSource = readFileSync(
  resolve(here, '../SkullSentinel.svelte'),
  'utf8'
);

/**
 * The body of a named @keyframes block, or '' when it is missing.
 * @param {string} source
 * @param {string} name
 */
function keyframesBody(source, name) {
  const start = source.indexOf(`@keyframes ${name}`);
  if (start < 0) return '';
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(open + 1, i);
    }
  }
  return '';
}

describe('Skull Sentinel motion budget (source check)', () => {
  it('removes the old 12 second patrol keyframes', () => {
    expect(skullSource).not.toContain('skull-patrol');
  });

  it('runs skull-sway for 8 to 10 seconds with a ±3% shift and ±4deg turn', () => {
    const match = skullSource.match(/animation:\s*skull-sway\s+([\d.]+)s/);
    expect(match).not.toBeNull();
    const seconds = Number(match?.[1]);
    expect(seconds).toBeGreaterThanOrEqual(8);
    expect(seconds).toBeLessThanOrEqual(10);
    const body = keyframesBody(skullSource, 'skull-sway');
    expect(body).toContain('translateX(-3%)');
    expect(body).toContain('translateX(3%)');
    expect(body).toContain('rotateY(4deg)');
    expect(body).toContain('rotateY(-4deg)');
  });
});

// The chess folder keeps to the motion,
// colour and media rules in requirements 17.1 to 17.6.
const CHESS_DIR = resolve(here, '../');

/** Every non-test source file in the chess folder, read as text. */
function chessSources() {
  const out = [];
  for (const name of readdirSync(CHESS_DIR, { recursive: true })) {
    const path = String(name);
    if (!/\.(svelte|js|ts|css)$/.test(path) || /\.test\./.test(path)) continue;
    out.push({ path, text: readFileSync(resolve(CHESS_DIR, path), 'utf8') });
  }
  return out;
}

describe('chess folder source guards', () => {
  const sources = chessSources();

  it('imports no GSAP', () => {
    for (const { path, text } of sources) {
      expect(text, path).not.toMatch(/from\s+['"]gsap/);
    }
  });

  it('references no video or animated GIF files', () => {
    for (const { path, text } of sources) {
      expect(text, path).not.toMatch(/\.(mp4|webm|gif)\b/);
      expect(text, path).not.toMatch(/<video/);
    }
  });

  it('uses no display font (Creepster)', () => {
    for (const { path, text } of sources) {
      expect(text, path).not.toMatch(/creepster/i);
    }
  });

  it('uses only the two ectoplasm greens as hex colours', () => {
    const allowed = new Set(['#39ff14', '#7cfc00']);
    for (const { path, text } of sources) {
      for (const [hex] of text.matchAll(
        /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g
      )) {
        expect(allowed.has(hex.toLowerCase()), `${path} uses ${hex}`).toBe(
          true
        );
      }
    }
  });

  it('animates only transform-family properties and opacity in the chess components', () => {
    const allowed = new Set([
      'transform',
      'opacity',
      'translate',
      'rotate',
      'scale'
    ]);
    for (const file of ['../SkullSentinel.svelte', 'SentinelHands.svelte']) {
      const text = readFileSync(resolve(here, file), 'utf8');
      let index = text.indexOf('@keyframes');
      while (index >= 0) {
        const body = keyframesBody(
          text,
          text.slice(index + 10, text.indexOf('{', index)).trim()
        );
        for (const [, property] of body.matchAll(/([a-z-]+)\s*:/g)) {
          expect(allowed.has(property), `${file} animates ${property}`).toBe(
            true
          );
        }
        index = text.indexOf('@keyframes', index + 10);
      }
    }
  });

  it('repeats the hand twitch no faster than every 3 seconds', () => {
    const text = readFileSync(resolve(here, 'SentinelHands.svelte'), 'utf8');
    const match = text.match(/animation:\s*hand-twitch\s+([\d.]+)s/);
    expect(Number(match?.[1])).toBeGreaterThanOrEqual(3);
  });

  it('covers .sentinel-hands with the reduced-motion block', () => {
    const text = readFileSync(resolve(here, 'SentinelHands.svelte'), 'utf8');
    const block = text.slice(
      text.indexOf('@media (prefers-reduced-motion: reduce)')
    );
    expect(block).toContain('.sentinel-hands');
    expect(block).toContain('animation: none !important');
  });
});
