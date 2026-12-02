// Which hand image to draw for each pose, and where its anchor sits. Pure data and functions.
// Development uses the concept placeholders; production art is wired in by a later task (T33).

/** The four hand poses the carry draws. */
export const HAND_POSES = ['grip', 'reach', 'pinch', 'release'];

/**
 * 'placeholder' in development, 'off' otherwise, until the production art lands.
 * @type {'production' | 'placeholder' | 'off'}
 */
export const HANDS_MODE = import.meta.env.DEV ? 'placeholder' : 'off';

const PLACEHOLDER_DIR = '/art/chess/hands/placeholder';

/** Concept files per pose and hand, with their pixel sizes. */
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
 * The production map is not built yet (T33), so 'production' also returns null for now.
 * Anchors are the image centre until T33 supplies the measured anchors.
 * @param {'production' | 'placeholder' | 'off'} mode
 * @returns {Record<'left' | 'right', Record<string, {src: string, width: number, height: number, anchor: {x: number, y: number}}>> | null}
 */
export function handArt(mode) {
	if (mode !== 'placeholder') return null;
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
