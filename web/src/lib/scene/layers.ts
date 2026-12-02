// dashboard-grimoire-v3 T17: the scene layer table. Values are copied from web/static/art/scene/ANIMATION-NOTES.md.
// `left`, `top` and `width` are percentages of the 16:9 stage. `width_px` and `height_px` are the intrinsic size of
// the base file, so each <img> reserves its box before it loads. Only the sky is eager (Requirement 8.1).

/** One painted layer of the scene, in z-order from back to front. */
export interface SceneLayer {
  /** Stable id, used as the key and in tests. */
  id: string;
  /** Stacking order; layers with the same z keep their table order. */
  z: number;
  /** Left edge, as a percentage of the stage width. */
  left: number;
  /** Top edge, as a percentage of the stage height. */
  top: number;
  /** Width, as a percentage of the stage width. */
  width: number;
  /** Base file name in `web/static/art/scene/`. */
  src: string;
  /** Responsive variants for `srcset`, when the notes list more than one. */
  srcset?: string;
  /** Intrinsic width of the base file in pixels. */
  width_px: number;
  /** Intrinsic height of the base file in pixels. */
  height_px: number;
  /** Static opacity from the notes. Omitted means fully opaque. */
  opacity?: number;
  /** Transform origin for layers that sway or rise. */
  origin?: string;
  /** True only for the sky, which loads before first paint. */
  eager?: boolean;
}

/** The scene layers, bottom to top. The distant and near bats are separate components (T21). */
export const SCENE_LAYERS: readonly SceneLayer[] = [
  {
    id: 'sky',
    z: 1,
    left: 0,
    top: 0,
    width: 100,
    src: '01-sky-1920.webp',
    srcset: '01-sky-1920.webp 1920w, 01-sky-2560.webp 2560w',
    width_px: 1920,
    height_px: 1080,
    eager: true
  },
  {
    id: 'moon-glow',
    z: 2,
    left: 7.29,
    top: -1.85,
    width: 27.08,
    src: '02-moon-1024.webp',
    srcset: '02-moon-1024.webp 1024w, 02-moon-1600.webp 1600w',
    width_px: 1024,
    height_px: 1007
  },
  {
    id: 'moon',
    z: 3,
    left: 7.29,
    top: -1.85,
    width: 27.08,
    src: '02-moon-1024.webp',
    srcset: '02-moon-1024.webp 1024w, 02-moon-1600.webp 1600w',
    width_px: 1024,
    height_px: 1007
  },
  {
    id: 'fog-far',
    z: 5,
    left: -2.08,
    top: 27.78,
    width: 104.17,
    src: '05a-fog-far-1920.webp',
    srcset: '05a-fog-far-1920.webp 1920w, 05a-fog-far-2384.webp 2384w',
    width_px: 1920,
    height_px: 393,
    opacity: 0.85
  },
  {
    id: 'fog-mid',
    z: 6,
    left: -4.69,
    top: 41.67,
    width: 109.38,
    src: '05b-fog-mid-1920.webp',
    srcset: '05b-fog-mid-1920.webp 1920w, 05b-fog-mid-2444.webp 2444w',
    width_px: 1920,
    height_px: 522,
    opacity: 0.8
  },
  {
    id: 'tree-left',
    z: 7,
    left: -4.17,
    top: 3.7,
    width: 44.55,
    src: '03a-tree-left-960.webp',
    srcset: '03a-tree-left-960.webp 960w, 03a-tree-left-1440.webp 1440w',
    width_px: 960,
    height_px: 1212,
    origin: '50% 100%'
  },
  {
    id: 'tree-right',
    z: 7,
    left: 76.11,
    top: 7.41,
    width: 27.01,
    src: '03b-tree-right-917.webp',
    width_px: 917,
    height_px: 1733,
    origin: '50% 100%'
  },
  {
    id: 'graves',
    z: 8,
    left: 0,
    top: 29.54,
    width: 100,
    src: '04-graves-fence-1920.webp',
    srcset: '04-graves-fence-1920.webp 1920w, 04-graves-fence-2461.webp 2461w',
    width_px: 1920,
    height_px: 791
  },
  {
    id: 'smoke-main',
    z: 9,
    left: 42.88,
    top: 15.74,
    width: 18.41,
    src: '07-spirit-smoke-720.webp',
    srcset: '07-spirit-smoke-720.webp 720w, 07-spirit-smoke-960.webp 960w',
    width_px: 720,
    height_px: 1670,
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
    width_px: 720,
    height_px: 1670,
    origin: '50% 100%'
  },
  {
    id: 'fog-near',
    z: 11,
    left: -7.29,
    top: 52.96,
    width: 114.58,
    src: '05c-fog-near-1920.webp',
    srcset: '05c-fog-near-1920.webp 1920w, 05c-fog-near-2560.webp 2560w',
    width_px: 1920,
    height_px: 522,
    opacity: 0.75
  }
];
