import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HAND_POSES, handArt, poseForPhase } from './hand-assets.js';
import { defined } from './test-arbitraries.js';

const HANDS = /** @type {const} */ (['left', 'right']);

// Plain paths, not `new URL(...)`: under happy-dom the global URL is not Node's, and fs rejects it.
const here = dirname(fileURLToPath(import.meta.url));
const PLACEHOLDER_ROOT = resolve(
  here,
  '../../../../../static/art/chess/hands/placeholder'
);
const PRODUCTION_ROOT = resolve(here, '../../../../../static/art/chess/hands');
const ANCHORS_FILE = resolve(
  here,
  '../../../../../../docs/design-refs/chess-bot-v3/hand-art/anchors.json'
);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

/**
 * Read width and height from a PNG's IHDR chunk.
 * @param {string} path
 */
function pngSize(path) {
  const bytes = readFileSync(path);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe('poseForPhase', () => {
  it('maps each carry phase to its hand pose', () => {
    expect(poseForPhase('grip')).toBe('grip');
    expect(poseForPhase('eyes')).toBe('grip');
    expect(poseForPhase('reach')).toBe('reach');
    expect(poseForPhase('grasp_lift')).toBe('pinch');
    expect(poseForPhase('carry')).toBe('pinch');
    expect(poseForPhase('pluck')).toBe('pinch');
    expect(poseForPhase('carry_off')).toBe('pinch');
    expect(poseForPhase('place')).toBe('release');
    expect(poseForPhase('hold')).toBe('release');
    expect(poseForPhase('return')).toBe('reach');
  });
});

describe('HANDS_MODE', () => {
  it('is placeholder in development', async () => {
    vi.stubEnv('DEV', true);
    vi.resetModules();
    const mod = await import('./hand-assets.js');
    expect(mod.HANDS_MODE).toBe('placeholder');
  });

  // test-change: BRK-2
  // The requirement changed (T33): production builds now ship the approved hand art, so hands are on outside development.
  it('is production outside development', async () => {
    vi.stubEnv('DEV', false);
    vi.resetModules();
    const mod = await import('./hand-assets.js');
    expect(mod.HANDS_MODE).toBe('production');
  });
});

describe('handArt', () => {
  it('returns null when hands are off', () => {
    expect(handArt('off')).toBeNull();
  });

  it('gives every hand and pose a source, size and anchor in placeholder mode', () => {
    const art = defined(handArt('placeholder'));
    for (const hand of HANDS) {
      for (const pose of HAND_POSES) {
        const entry = art[hand][pose];
        expect(entry.src).toMatch(
          /^\/art\/chess\/hands\/placeholder\/.+\.png$/
        );
        expect(entry.width).toBeGreaterThan(0);
        expect(entry.height).toBeGreaterThan(0);
        expect(entry.anchor.x).toBeGreaterThan(0);
        expect(entry.anchor.y).toBeGreaterThan(0);
      }
    }
  });

  it('points the pinch pose at the tap sprites', () => {
    const art = defined(handArt('placeholder'));
    expect(art.left.pinch.src).toContain('hand-tap-left.png');
    expect(art.right.pinch.src).toContain('hand-tap-right.png');
  });

  it('gives every production hand and pose a 160 x 256 WebP and the reported anchor', () => {
    const anchors = JSON.parse(readFileSync(ANCHORS_FILE, 'utf8'));
    const art = defined(handArt('production'));
    for (const hand of HANDS) {
      for (const pose of HAND_POSES) {
        const entry = art[hand][pose];
        const key = `hand-${hand}-${pose}`;
        expect(entry.src).toBe(`/art/chess/hands/${key}.webp`);
        expect(entry.width).toBe(160);
        expect(entry.height).toBe(256);
        expect(entry.anchor).toEqual({
          x: anchors[key].anchor1x[0],
          y: anchors[key].anchor1x[1]
        });
      }
    }
  });
});

describe('production hand files', () => {
  const names = /** @type {string[]} */ ([]);
  for (const hand of HANDS) {
    for (const pose of HAND_POSES) {
      names.push(`hand-${hand}-${pose}`);
    }
  }

  it('holds all 32 files, each in WebP and PNG at 1x and 2x', () => {
    let count = 0;
    for (const name of names) {
      for (const suffix of ['', '@2x']) {
        for (const ext of ['webp', 'png']) {
          expect(
            existsSync(join(PRODUCTION_ROOT, `${name}${suffix}.${ext}`))
          ).toBe(true);
          count += 1;
        }
      }
    }
    expect(count).toBe(32);
  });

  it('has PNG fallbacks of 160 x 256 at 1x and 320 x 512 at 2x', () => {
    for (const name of names) {
      expect(pngSize(join(PRODUCTION_ROOT, `${name}.png`))).toEqual({
        width: 160,
        height: 256
      });
      expect(pngSize(join(PRODUCTION_ROOT, `${name}@2x.png`))).toEqual({
        width: 320,
        height: 512
      });
    }
  });
});

describe('placeholder folder', () => {
  it('holds the six concept PNGs', () => {
    for (const file of [
      'hand-idle-left.png',
      'hand-idle-right.png',
      'hand-hover-left.png',
      'hand-hover-right.png',
      'hand-tap-left.png',
      'hand-tap-right.png'
    ]) {
      expect(existsSync(join(PLACEHOLDER_ROOT, file))).toBe(true);
    }
  });

  it('says in its README that it is concept only', () => {
    const readme = readFileSync(join(PLACEHOLDER_ROOT, 'README.md'), 'utf8');
    expect(readme).toContain('concept only, not for production');
  });
});
