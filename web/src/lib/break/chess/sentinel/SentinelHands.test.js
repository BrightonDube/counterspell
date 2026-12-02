import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';

import SentinelHands from './SentinelHands.svelte';

afterEach(cleanup);

/** A 400 px board with 50 px squares, measured from the top-left of the container. */
const GEOMETRY = { rect: { left: 0, top: 0, width: 400, height: 400 }, sq: 50, rail: 17.5 };

/** Art whose file names carry the pose, so a test can see which pose was drawn. */
function makeArt() {
	const entry = (hand, pose) => ({
		src: `/${pose}-${hand}.png`,
		width: 100,
		height: 200,
		anchor: { x: 50, y: 10 }
	});
	const poses = ['grip', 'reach', 'pinch', 'release'];
	return {
		left: Object.fromEntries(poses.map((p) => [p, entry('left', p)])),
		right: Object.fromEntries(poses.map((p) => [p, entry('right', p)]))
	};
}

/** The hand images in the rendered root. */
function handImages(container) {
	return [...container.querySelectorAll('.sentinel-hands img')];
}

/** The top offset in pixels of a hand image, read from its inline style. */
function topOf(img) {
	return Number.parseFloat(img.style.top);
}

describe('SentinelHands accessibility', () => {
	it('is hidden from assistive technology and has no pointer events', () => {
		const { container } = render(SentinelHands, {
			props: { geometry: GEOMETRY, art: makeArt() }
		});
		const root = container.querySelector('.sentinel-hands');
		expect(root?.getAttribute('aria-hidden')).toBe('true');
		expect(root?.getAttribute('style')).toContain('pointer-events: none');
		expect(getComputedStyle(root).pointerEvents).toBe('none');
	});

	it('has no focusable element', () => {
		const { container } = render(SentinelHands, {
			props: { geometry: GEOMETRY, art: makeArt() }
		});
		expect(container.querySelectorAll('a, button, input, [tabindex]')).toHaveLength(0);
	});

	it('gives each hand empty alt text and blocks dragging', () => {
		const { container } = render(SentinelHands, {
			props: { geometry: GEOMETRY, art: makeArt() }
		});
		for (const img of handImages(container)) {
			expect(img.getAttribute('alt')).toBe('');
			expect(img.getAttribute('draggable')).toBe('false');
			expect(img.getAttribute('width')).toBe('100');
			expect(img.getAttribute('height')).toBe('200');
		}
	});
});

describe('SentinelHands rest poses', () => {
	it('draws both hands in the grip pose when there is no frame', () => {
		const { container } = render(SentinelHands, {
			props: { geometry: GEOMETRY, art: makeArt() }
		});
		const srcs = handImages(container).map((img) => img.getAttribute('src'));
		expect(srcs).toEqual(['/grip-left.png', '/grip-right.png']);
	});

	it('renders nothing without geometry', () => {
		const { container } = render(SentinelHands, { props: { geometry: null, art: makeArt() } });
		expect(container.querySelector('.sentinel-hands')).toBeNull();
	});

	it('renders nothing without art', () => {
		const { container } = render(SentinelHands, { props: { geometry: GEOMETRY, art: null } });
		expect(container.querySelector('.sentinel-hands')).toBeNull();
	});

	it('hides a hand whose image fails and reports it', () => {
		const onhanderror = vi.fn();
		const { container } = render(SentinelHands, {
			props: { geometry: GEOMETRY, art: makeArt(), onhanderror }
		});
		const left = handImages(container).find((img) => img.getAttribute('src') === '/grip-left.png');
		await fireEvent.error(left);
		expect(onhanderror).toHaveBeenCalledWith('left');
		expect(handImages(container).map((img) => img.getAttribute('src'))).toEqual(['/grip-right.png']);
	});

	it('adds the flinch class to both hands for the check pose', () => {
		const { container } = render(SentinelHands, {
			props: { geometry: GEOMETRY, art: makeArt(), pose: 'check' }
		});
		for (const img of handImages(container)) {
			expect(img.classList.contains('hand-flinch')).toBe(true);
		}
	});

	it('uses the release pose for the victorious pose', () => {
		const { container } = render(SentinelHands, {
			props: { geometry: GEOMETRY, art: makeArt(), pose: 'victorious' }
		});
		const srcs = handImages(container).map((img) => img.getAttribute('src'));
		expect(srcs).toEqual(['/release-left.png', '/release-right.png']);
	});

	it('drops the grip 3 px for the defeated pose', () => {
		const idle = render(SentinelHands, {
			props: { geometry: GEOMETRY, art: makeArt(), pose: 'idle' }
		});
		const defeated = render(SentinelHands, {
			props: { geometry: GEOMETRY, art: makeArt(), pose: 'defeated' }
		});
		const idleTop = topOf(handImages(idle.container)[0]);
		const defeatedTop = topOf(handImages(defeated.container)[0]);
		expect(defeatedTop - idleTop).toBeCloseTo(3, 6);
	});
});
