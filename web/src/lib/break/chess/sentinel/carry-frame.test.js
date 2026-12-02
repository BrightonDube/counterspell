import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { cubicBezier, smoothstep, arcPoint } from './carry-frame.js';

describe('easing', () => {
	it('cubicBezier(0.2, 0.9, 0.25, 1.15) is 0 at 0 and 1 at 1', () => {
		const f = cubicBezier(0.2, 0.9, 0.25, 1.15);
		expect(f(0)).toBe(0);
		expect(f(1)).toBe(1);
	});

	it('smoothstep at 0.5 is 0.5', () => {
		expect(smoothstep(0.5)).toBe(0.5);
	});
});

describe('Property 11: arcPoint', () => {
	// Feature: chess-bot-v3, Property 11: carry arc
	const pt = fc.record({ u: fc.double({ min: 0, max: 8, noNaN: true }), v: fc.double({ min: 0, max: 8, noNaN: true }) });

	it('starts at a, ends at b, and lifts by exactly arc at s = 0.5', () => {
		fc.assert(
			fc.property(pt, pt, fc.double({ min: 0, max: 0.5, noNaN: true }), (a, b, arc) => {
				const start = arcPoint(a, b, 0, arc);
				const end = arcPoint(a, b, 1, arc);
				expect(start.u).toBeCloseTo(a.u, 9);
				expect(start.v).toBeCloseTo(a.v, 9);
				expect(end.u).toBeCloseTo(b.u, 9);
				expect(end.v).toBeCloseTo(b.v, 9);
				const mid = arcPoint(a, b, 0.5, arc);
				const line = { u: (a.u + b.u) / 2, v: (a.v + b.v) / 2 };
				expect(line.v - mid.v).toBeCloseTo(arc, 9);
			}),
			{ numRuns: 100 }
		);
	});

	it('never sinks below the straight line (lift is never negative), and clamps s to [0, 1]', () => {
		fc.assert(
			fc.property(pt, pt, fc.double({ min: 0, max: 0.5, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (a, b, arc, s) => {
				const p = arcPoint(a, b, s, arc);
				const line = { v: a.v + (b.v - a.v) * s };
				expect(p.v).toBeLessThanOrEqual(line.v + 1e-9);
				expect(arcPoint(a, b, -5, arc)).toEqual(arcPoint(a, b, 0, arc));
				expect(arcPoint(a, b, 5, arc)).toEqual(arcPoint(a, b, 1, arc));
			}),
			{ numRuns: 100 }
		);
	});
});
