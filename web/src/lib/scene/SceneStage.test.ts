// dashboard-grimoire-v3 T18: the static scene stage. Layers render in z-order, every image is decorative and
// loads lazily except the sky, an image error hides only its own layer, and the wrapper carries the placeholder
// colour (Requirements 5.1, 5.2, 5.9, 4.4, 8.1 to 8.4).
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import SceneStage from './SceneStage.svelte';

afterEach(() => cleanup());

/** Base file names in the order the layers must paint, bottom to top. */
const ORDER = [
	'01-sky-1920.webp',
	'02-moon-1024.webp',
	'02-moon-1024.webp',
	'05a-fog-far-1920.webp',
	'05b-fog-mid-1920.webp',
	'03a-tree-left-960.webp',
	'03b-tree-right-917.webp',
	'04-graves-fence-1920.webp',
	'07-spirit-smoke-720.webp',
	'07-spirit-smoke-720.webp',
	'05c-fog-near-1920.webp'
];

const fileName = (src: string | null) => (src ?? '').split('/').pop();

describe('SceneStage static render', () => {
	it('renders the eleven layers in z-order', () => {
		const { container } = render(SceneStage);
		const images = Array.from(container.querySelectorAll('img'));
		expect(images.map((img) => fileName(img.getAttribute('src')))).toEqual(ORDER);
	});

	it('marks every image as decorative and decodes it asynchronously', () => {
		const { container } = render(SceneStage);
		for (const img of container.querySelectorAll('img')) {
			expect(img.getAttribute('alt')).toBe('');
			expect(img.getAttribute('aria-hidden')).toBe('true');
			expect(img.getAttribute('decoding')).toBe('async');
		}
	});

	it('lazy-loads every layer except the sky', () => {
		const { container } = render(SceneStage);
		const images = Array.from(container.querySelectorAll('img'));
		const sky = images[0];
		expect(sky.getAttribute('loading')).not.toBe('lazy');
		for (const img of images.slice(1)) {
			expect(img.getAttribute('loading')).toBe('lazy');
		}
	});

	it('reserves each box with the intrinsic width and height of its base file', () => {
		const { container } = render(SceneStage);
		const images = Array.from(container.querySelectorAll('img'));
		const moon = images[1];
		const tree = images[5];
		expect(moon.getAttribute('width')).toBe('1024');
		expect(moon.getAttribute('height')).toBe('1007');
		expect(tree.getAttribute('width')).toBe('960');
		expect(tree.getAttribute('height')).toBe('1212');
	});

	it('positions each layer with the percentages from the notes', () => {
		const { container } = render(SceneStage);
		const fogFar = Array.from(container.querySelectorAll('img')).find((img) =>
			(img.getAttribute('src') ?? '').endsWith('05a-fog-far-1920.webp')
		);
		expect(fogFar?.style.left).toBe('-2.08%');
		expect(fogFar?.style.top).toBe('27.78%');
		expect(fogFar?.style.width).toBe('104.17%');
		expect(fogFar?.style.opacity).toBe('0.85');
	});

	it('renders no video element', () => {
		const { container } = render(SceneStage);
		expect(container.querySelector('video')).toBeNull();
	});

	it('paints the placeholder colour behind the layers', () => {
		const { container } = render(SceneStage);
		const root = container.querySelector<HTMLElement>('.scene');
		expect(root?.style.backgroundColor).toBe('#0d1214');
	});

	it('hides only the layer whose image fails to load', async () => {
		const { container } = render(SceneStage);
		const images = Array.from(container.querySelectorAll('img'));
		const failing = images[3];
		await fireEvent.error(failing);
		expect(failing.hidden).toBe(true);
		for (const [index, img] of images.entries()) {
			if (index !== 3) expect(img.hidden, `layer ${index}`).toBe(false);
		}
	});
});
