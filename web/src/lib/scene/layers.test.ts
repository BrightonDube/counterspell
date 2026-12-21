// dashboard-grimoire-v3 T17: the scene layer table. The expected values below are typed in by hand from
// web/static/art/scene/ANIMATION-NOTES.md (z-order, left/top/width in % of the stage, opacity, origin) and
// the intrinsic pixel sizes read from each WebP header. They are literals, not computed from the module.
import { describe, expect, it } from 'vitest';
import { SCENE_LAYERS } from './layers';

interface ExpectedLayer {
  id: string;
  z: number;
  left: number;
  top: number;
  width: number;
  src: string;
  intrinsicWidth: number;
  intrinsicHeight: number;
  opacity?: number;
  origin?: string;
  eager?: boolean;
}

const EXPECTED: ExpectedLayer[] = [
  {
    id: 'sky',
    z: 1,
    left: 0,
    top: 0,
    width: 100,
    src: '01-sky-1920.webp',
    intrinsicWidth: 1920,
    intrinsicHeight: 1080,
    eager: true
  },
  {
    id: 'moon-glow',
    z: 2,
    left: 7.29,
    top: -1.85,
    width: 27.08,
    src: '02-moon-1024.webp',
    intrinsicWidth: 1024,
    intrinsicHeight: 1007
  },
  {
    id: 'moon',
    z: 3,
    left: 7.29,
    top: -1.85,
    width: 27.08,
    src: '02-moon-1024.webp',
    intrinsicWidth: 1024,
    intrinsicHeight: 1007
  },
  {
    id: 'fog-far',
    z: 5,
    left: -2.08,
    top: 27.78,
    width: 104.17,
    src: '05a-fog-far-1920.webp',
    intrinsicWidth: 1920,
    intrinsicHeight: 393,
    opacity: 0.85
  },
  {
    id: 'fog-mid',
    z: 6,
    left: -4.69,
    top: 41.67,
    width: 109.38,
    src: '05b-fog-mid-1920.webp',
    intrinsicWidth: 1920,
    intrinsicHeight: 522,
    opacity: 0.8
  },
  {
    id: 'tree-left',
    z: 7,
    left: -4.17,
    top: 3.7,
    width: 44.55,
    src: '03a-tree-left-960.webp',
    intrinsicWidth: 960,
    intrinsicHeight: 1212,
    origin: '50% 100%'
  },
  {
    id: 'tree-right',
    z: 7,
    left: 76.11,
    top: 7.41,
    width: 27.01,
    src: '03b-tree-right-917.webp',
    intrinsicWidth: 917,
    intrinsicHeight: 1733,
    origin: '50% 100%'
  },
  {
    id: 'graves',
    z: 8,
    left: 0,
    top: 29.54,
    width: 100,
    src: '04-graves-fence-1920.webp',
    intrinsicWidth: 1920,
    intrinsicHeight: 791
  },
  {
    id: 'smoke-main',
    z: 9,
    left: 42.88,
    top: 15.74,
    width: 18.41,
    src: '07-spirit-smoke-720.webp',
    intrinsicWidth: 720,
    intrinsicHeight: 1670,
    opacity: 0.95,
    origin: '50% 100%'
  },
  {
    id: 'smoke-ghost',
    z: 9,
    left: 42.88,
    top: 15.74,
    width: 18.41,
    src: '07-spirit-smoke-720.webp',
    intrinsicWidth: 720,
    intrinsicHeight: 1670,
    origin: '50% 100%'
  },
  {
    id: 'fog-near',
    z: 11,
    left: -7.29,
    top: 52.96,
    width: 114.58,
    src: '05c-fog-near-1920.webp',
    intrinsicWidth: 1920,
    intrinsicHeight: 522,
    opacity: 0.75
  }
];

describe('SCENE_LAYERS', () => {
  it('has the eleven layers from ANIMATION-NOTES in the same order and with the same values', () => {
    expect(SCENE_LAYERS.map((layer) => layer.id)).toEqual(
      EXPECTED.map((layer) => layer.id)
    );
    for (const expected of EXPECTED) {
      const actual = SCENE_LAYERS.find((layer) => layer.id === expected.id);
      expect(actual, expected.id).toBeDefined();
      expect(actual?.z, `${expected.id} z`).toBe(expected.z);
      expect(actual?.left, `${expected.id} left`).toBe(expected.left);
      expect(actual?.top, `${expected.id} top`).toBe(expected.top);
      expect(actual?.width, `${expected.id} width`).toBe(expected.width);
      expect(actual?.src, `${expected.id} src`).toBe(expected.src);
      expect(actual?.opacity, `${expected.id} opacity`).toBe(expected.opacity);
      expect(actual?.origin, `${expected.id} origin`).toBe(expected.origin);
    }
  });

  it('gives every layer the intrinsic width and height of its base file', () => {
    for (const expected of EXPECTED) {
      const actual = SCENE_LAYERS.find((layer) => layer.id === expected.id);
      expect(actual?.width_px, `${expected.id} intrinsic width`).toBe(
        expected.intrinsicWidth
      );
      expect(actual?.height_px, `${expected.id} intrinsic height`).toBe(
        expected.intrinsicHeight
      );
    }
  });

  it('marks only the sky as eager', () => {
    const eager = SCENE_LAYERS.filter((layer) => layer.eager === true).map(
      (layer) => layer.id
    );
    expect(eager).toEqual(['sky']);
  });

  it('uses the 2560 sky and 1600 moon variants in srcset for large screens', () => {
    const sky = SCENE_LAYERS.find((layer) => layer.id === 'sky');
    const moon = SCENE_LAYERS.find((layer) => layer.id === 'moon');
    expect(sky?.srcset).toBe('01-sky-1920.webp 1920w, 01-sky-2560.webp 2560w');
    expect(moon?.srcset).toBe(
      '02-moon-1024.webp 1024w, 02-moon-1600.webp 1600w'
    );
  });
});
