import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { squareCell, squarePoint, squareUnits } from './geometry.js';

const RECT = { left: 20, top: 40, width: 640, height: 640 };
const SQUARES = [];
for (const f of 'abcdefgh') for (const r of '12345678') SQUARES.push(`${f}${r}`);

describe('squarePoint', () => {
	it('maps white corners and centre squares to literal pixels', () => {
		expect(squarePoint('a8', RECT, 'white')).toEqual({ x: 60, y: 80 });
		expect(squarePoint('h1', RECT, 'white')).toEqual({ x: 620, y: 640 });
		expect(squarePoint('h8', RECT, 'white')).toEqual({ x: 620, y: 80 });
		expect(squarePoint('a1', RECT, 'white')).toEqual({ x: 60, y: 640 });
	});

	it('maps e2 for a black (flipped) board to (300, 160)', () => {
		// The design text says (340,120); its own mapping gives (300,160). See blockers log.
		expect(squarePoint('e2', RECT, 'black')).toEqual({ x: 300, y: 160 });
	});
});

describe('squareCell', () => {
	it('throws RangeError for an off-board square', () => {
		expect(() => squareCell('i9', 'white')).toThrow(RangeError);
	});
});

describe('Property 1: square mapping is a bijection and symmetric', () => {
	// Feature: chess-bot-v3, Property 1: square mapping
	it('gives 64 distinct centres inside the rect, with 180 degree symmetry between orientations', () => {
		const points = SQUARES.map((s) => squarePoint(s, RECT, 'white'));
		const keys = new Set(points.map((p) => `${p.x},${p.y}`));
		expect(keys.size).toBe(64);
		for (const p of points) {
			expect(p.x).toBeGreaterThan(RECT.left);
			expect(p.x).toBeLessThan(RECT.left + RECT.width);
			expect(p.y).toBeGreaterThan(RECT.top);
			expect(p.y).toBeLessThan(RECT.top + RECT.height);
		}
		fc.assert(
			fc.property(fc.constantFrom(...SQUARES), (square) => {
				const w = squarePoint(square, RECT, 'white');
				const b = squarePoint(square, RECT, 'black');
				const cx = RECT.left + RECT.width / 2;
				const cy = RECT.top + RECT.height / 2;
				expect(b.x).toBeCloseTo(2 * cx - w.x, 9);
				expect(b.y).toBeCloseTo(2 * cy - w.y, 9);
			}),
			{ numRuns: 100 }
		);
	});

	it('squareUnits matches the pixel centre in board units', () => {
		const u = squareUnits('e2', 'black');
		expect(u).toEqual({ u: 3.5, v: 1.5 });
	});
});

describe('Property 2: hover point and right-edge mirror', () => {
	// Feature: chess-bot-v3, Property 2: hover point and mirror
	it('keeps the hand box inside the board for every square, orientation and width', async () => {
		const { hoverUnits } = await import('./geometry.js');
		fc.assert(
			fc.property(
				fc.constantFrom(...SQUARES),
				fc.constantFrom('white', 'black'),
				fc.constantFrom(0.5, 0.9),
				(square, orientation, w) => {
					const h = hoverUnits(square, orientation, w);
					expect(h.u - w / 2).toBeGreaterThanOrEqual(0);
					expect(h.u + w / 2).toBeLessThanOrEqual(8);
					const c = squareUnits(square, orientation);
					if (!h.mirrored) {
						expect(h.u).toBeCloseTo(c.u + 0.25, 9);
					} else {
						expect(h.u).toBeCloseTo(c.u - 0.25, 9);
					}
					expect(h.v).toBeCloseTo(c.v - 0.05, 9);
				}
			),
			{ numRuns: 100 }
		);
	});

	it('mirrors a piece on the right edge; h1 with width 0.5 is not mirrored', async () => {
		const { hoverUnits } = await import('./geometry.js');
		// The spec's example says u = 7.25. Its own rule (u + w/2 > 8) gives 7.75 with no mirror.
		// The rule is implemented as written. See docs/kiro-log/chess-bot-v3-blockers.md.
		expect(hoverUnits('h1', 'white', 0.5)).toEqual({ u: 7.75, v: 7.45, mirrored: false });
		expect(hoverUnits('h1', 'white', 0.9)).toEqual({ u: 7.25, v: 7.45, mirrored: true });
	});
});
