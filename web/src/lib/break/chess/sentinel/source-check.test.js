// Source checks for the Skull Sentinel motion budget. They read the component files as text,
// so a motion rule that is written in the CSS cannot drift without a test failing.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const skullSource = readFileSync(new URL('../SkullSentinel.svelte', import.meta.url), 'utf8');

/** The body of a named @keyframes block, or '' when it is missing. */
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
		const seconds = Number(match[1]);
		expect(seconds).toBeGreaterThanOrEqual(8);
		expect(seconds).toBeLessThanOrEqual(10);
		const body = keyframesBody(skullSource, 'skull-sway');
		expect(body).toContain('translateX(-3%)');
		expect(body).toContain('translateX(3%)');
		expect(body).toContain('rotateY(4deg)');
		expect(body).toContain('rotateY(-4deg)');
	});
});
