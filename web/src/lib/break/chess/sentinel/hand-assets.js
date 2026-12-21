// Which hand image to draw for each pose, and where its anchor sits. Pure data and functions.
// Production uses the approved hand art in static/art/chess/hands (T33). Development uses the concept placeholders.

/** The four hand poses the carry draws. */
export const HAND_POSES = ['grip', 'reach', 'pinch', 'release'];

/**
 * 'placeholder' in development, 'production' in production builds.
 * @type {'production' | 'placeholder'}
 */
export const HANDS_MODE = import.meta.env.DEV ? 'placeholder' : 'production';

const PLACEHOLDER_DIR = '/art/chess/hands/placeholder';
const PRODUCTION_DIR = '/art/chess/hands';

/** Canvas size of every production hand image at 1x. */
export const PRODUCTION_SIZE = { width: 160, height: 256 };

/**
 * Anchor pixel (x, y) on the 1x canvas for each production hand file, from
 * docs/design-refs/chess-bot-v3/hand-art/anchors.json. The grip anchor is the centre of the clasp.
 * @type {Record<string, {x: number, y: number}>}
 */
export const PRODUCTION_ANCHORS = {
  'left-grip': { x: 91, y: 179 },
  'left-reach': { x: 103, y: 209 },
  'left-pinch': { x: 107, y: 183 },
  'left-release': { x: 69, y: 206 },
  'right-grip': { x: 68, y: 179 },
  'right-reach': { x: 56, y: 205 },
  'right-pinch': { x: 71, y: 196 },
  'right-release': { x: 90, y: 206 }
};

/** Concept files per pose and hand, with their pixel sizes. */
/** @type {Record<string, Record<'left' | 'right', {file: string, width: number, height: number}>>} */
const PLACEHOLDER_FILES = {
  grip: {
    left: { file: 'hand-idle-left.png', width: 121, height: 206 },
    right: { file: 'hand-idle-right.png', width: 123, height: 205 }
  },
  reach: {
    left: { file: 'hand-hover-left.png', width: 128, height: 214 },
    right: { file: 'hand-hover-right.png', width: 121, height: 270 }
  },
  pinch: {
    left: { file: 'hand-tap-left.png', width: 123, height: 237 },
    right: { file: 'hand-tap-right.png', width: 123, height: 256 }
  },
  release: {
    left: { file: 'hand-hover-left.png', width: 128, height: 214 },
    right: { file: 'hand-hover-right.png', width: 121, height: 270 }
  }
};

/**
 * Build the per-hand, per-pose art map for a mode. Returns null when hands are off.
 * Production entries use the 1x WebP (the 2x files are for high-density screens) and the measured anchors.
 * @param {'production' | 'placeholder' | 'off'} mode
 * @returns {Record<'left' | 'right', Record<string, {src: string, width: number, height: number, anchor: {x: number, y: number}}>> | null}
 */
export function handArt(mode) {
  if (mode === 'production') {
    /** @type {Record<'left' | 'right', Record<string, {src: string, width: number, height: number, anchor: {x: number, y: number}}>>} */
    const map = { left: {}, right: {} };
    for (const pose of HAND_POSES) {
      for (const hand of /** @type {const} */ (['left', 'right'])) {
        map[hand][pose] = {
          src: `${PRODUCTION_DIR}/hand-${hand}-${pose}.webp`,
          width: PRODUCTION_SIZE.width,
          height: PRODUCTION_SIZE.height,
          anchor: PRODUCTION_ANCHORS[`${hand}-${pose}`]
        };
      }
    }
    return map;
  }
  if (mode !== 'placeholder') return null;
  /** @type {Record<'left' | 'right', Record<string, {src: string, width: number, height: number, anchor: {x: number, y: number}}>>} */
  const map = { left: {}, right: {} };
  for (const pose of HAND_POSES) {
    for (const hand of /** @type {const} */ (['left', 'right'])) {
      const { file, width, height } = PLACEHOLDER_FILES[pose][hand];
      map[hand][pose] = {
        src: `${PLACEHOLDER_DIR}/${file}`,
        width,
        height,
        anchor: { x: width / 2, y: height / 2 }
      };
    }
  }
  return map;
}

/**
 * The hand pose for a carry phase.
 * @param {string} phase
 * @returns {'grip' | 'reach' | 'pinch' | 'release'}
 */
export function poseForPhase(phase) {
  switch (phase) {
    case 'reach':
    case 'return':
      return 'reach';
    case 'grasp_lift':
    case 'carry':
    case 'pluck':
    case 'carry_off':
      return 'pinch';
    case 'place':
    case 'hold':
      return 'release';
    default:
      // grip, eyes and anything unknown rest on the rail.
      return 'grip';
  }
}
