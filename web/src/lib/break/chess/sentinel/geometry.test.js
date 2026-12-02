import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { squareCell, squarePoint, squareUnits } from './geometry.js';
import { defined } from './test-arbitraries.js';

const RECT = { left: 20, top: 40, width: 640, height: 640 };
const SQUARES = /** @type {string[]} */ ([]);
for (const f of 'abcdefgh')
  for (const r of '12345678') SQUARES.push(`${f}${r}`);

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
    const a = hoverUnits('h1', 'white', 0.5);
    expect(a.u).toBeCloseTo(7.75, 12);
    expect(a.v).toBeCloseTo(7.45, 12);
    expect(a.mirrored).toBe(false);
    const b = hoverUnits('h1', 'white', 0.9);
    expect(b.u).toBeCloseTo(7.25, 12);
    expect(b.mirrored).toBe(true);
  });
});

describe('hand widths and grip anchors', () => {
  it('uses 1.0 for reach and 0.9 for pinch, scaled by 0.85 on small boards', async () => {
    const { handWidthUnits } = await import('./geometry.js');
    expect(handWidthUnits('reach', false)).toBe(1.0);
    expect(handWidthUnits('pinch', false)).toBe(0.9);
    expect(handWidthUnits('reach', true)).toBeCloseTo(0.85, 12);
    expect(handWidthUnits('pinch', true)).toBeCloseTo(0.765, 12);
  });

  it('places grips at u = 2.4 and 5.6 with v = -0.16 for a 0.32 rail', async () => {
    const { gripAnchors } = await import('./geometry.js');
    const g = gripAnchors(0.32);
    expect(g.left.u).toBeCloseTo(2.4, 12);
    expect(g.right.u).toBeCloseTo(5.6, 12);
    expect(g.left.v).toBeCloseTo(-0.16, 12);
    expect(g.right.v).toBeCloseTo(-0.16, 12);
  });

  it('Property 16: fingertip points are above the playable top for any rail height', async () => {
    // Holds by construction: v = -rail/2 is <= 0, so the grip is above the Playable_Rect top.
    const { gripAnchors } = await import('./geometry.js');
    fc.assert(
      fc.property(fc.double({ min: 0, max: 2, noNaN: true }), (rail) => {
        const g = gripAnchors(rail);
        expect(g.left.v).toBeLessThanOrEqual(0);
        expect(g.right.v).toBeLessThanOrEqual(0);
      }),
      { numRuns: 100 }
    );
  });
});

describe('measurePlayable', () => {
  /**
   * @param {number} left
   * @param {number} top
   * @param {number} width
   * @param {number} height
   */
  const box = (left, top, width, height) => ({
    left,
    top,
    width,
    height,
    getBoundingClientRect() {
      return this;
    }
  });

  it('uses the rect.border-inner child when it exists', async () => {
    const { measurePlayable } = await import('./geometry.js');
    const inner = box(30, 50, 640, 640);
    const board = {
      ...box(20, 40, 680, 680),
      querySelector: (/** @type {string} */ s) =>
        s === 'rect.border-inner' ? inner : null
    };
    const container = box(10, 10, 800, 800);
    const m = defined(measurePlayable(board, container));
    expect(m.rect).toEqual({ left: 20, top: 40, width: 640, height: 640 });
    expect(m.sq).toBe(80);
  });

  it('falls back to an inset of width / 25 when the child is missing', async () => {
    const { measurePlayable } = await import('./geometry.js');
    const board = { ...box(0, 0, 500, 500), querySelector: () => null };
    const m = defined(measurePlayable(board, box(0, 0, 500, 500)));
    expect(m.rect.left).toBeCloseTo(20, 12);
    expect(m.rect.width).toBeCloseTo(460, 12);
  });

  it('returns null for a null board and for zero width', async () => {
    const { measurePlayable } = await import('./geometry.js');
    expect(measurePlayable(null, box(0, 0, 1, 1))).toBeNull();
    expect(
      measurePlayable(
        { ...box(0, 0, 0, 0), querySelector: () => null },
        box(0, 0, 1, 1)
      )
    ).toBeNull();
  });
});
