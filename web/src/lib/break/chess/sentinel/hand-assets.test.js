import { existsSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HAND_POSES, handArt, poseForPhase } from './hand-assets.js';

const PLACEHOLDER_ROOT = new URL('../../../../../static/art/chess/hands/placeholder/', import.meta.url);

afterEach(() => {
	vi.unstubAllEnvs();
	vi.resetModules();
});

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

	it('is off outside development', async () => {
		vi.stubEnv('DEV', false);
		vi.resetModules();
		const mod = await import('./hand-assets.js');
		expect(mod.HANDS_MODE).toBe('off');
	});
});

describe('handArt', () => {
	it('returns null when hands are off', () => {
		expect(handArt('off')).toBeNull();
	});

	it('gives every hand and pose a source, size and anchor in placeholder mode', () => {
		const art = handArt('placeholder');
		for (const hand of ['left', 'right']) {
			for (const pose of HAND_POSES) {
				const entry = art[hand][pose];
				expect(entry.src).toMatch(/^\/art\/chess\/hands\/placeholder\/.+\.png$/);
				expect(entry.width).toBeGreaterThan(0);
				expect(entry.height).toBeGreaterThan(0);
				expect(entry.anchor.x).toBeGreaterThan(0);
				expect(entry.anchor.y).toBeGreaterThan(0);
			}
		}
	});

	it('points the pinch pose at the tap sprites', () => {
		const art = handArt('placeholder');
		expect(art.left.pinch.src).toContain('hand-tap-left.png');
		expect(art.right.pinch.src).toContain('hand-tap-right.png');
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
			expect(existsSync(new URL(file, PLACEHOLDER_ROOT))).toBe(true);
		}
	});

	it('says in its README that it is concept only', () => {
		const readme = readFileSync(new URL('README.md', PLACEHOLDER_ROOT), 'utf8');
		expect(readme).toContain('concept only, not for production');
	});
});
