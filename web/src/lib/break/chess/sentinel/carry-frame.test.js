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
  const pt = fc.record({
    u: fc.double({ min: 0, max: 8, noNaN: true }),
    v: fc.double({ min: 0, max: 8, noNaN: true })
  });

  it('starts at a, ends at b, and lifts by exactly arc at s = 0.5', () => {
    fc.assert(
      fc.property(
        pt,
        pt,
        fc.double({ min: 0, max: 0.5, noNaN: true }),
        (a, b, arc) => {
          const start = arcPoint(a, b, 0, arc);
          const end = arcPoint(a, b, 1, arc);
          expect(start.u).toBeCloseTo(a.u, 9);
          expect(start.v).toBeCloseTo(a.v, 9);
          expect(end.u).toBeCloseTo(b.u, 9);
          expect(end.v).toBeCloseTo(b.v, 9);
          const mid = arcPoint(a, b, 0.5, arc);
          const line = { u: (a.u + b.u) / 2, v: (a.v + b.v) / 2 };
          expect(line.v - mid.v).toBeCloseTo(arc, 9);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('never sinks below the straight line (lift is never negative), and clamps s to [0, 1]', () => {
    fc.assert(
      fc.property(
        pt,
        pt,
        fc.double({ min: 0, max: 0.5, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (a, b, arc, s) => {
          const p = arcPoint(a, b, s, arc);
          const line = { v: a.v + (b.v - a.v) * s };
          expect(p.v).toBeLessThanOrEqual(line.v + 1e-9);
          expect(arcPoint(a, b, -5, arc)).toEqual(arcPoint(a, b, 0, arc));
          expect(arcPoint(a, b, 5, arc)).toEqual(arcPoint(a, b, 1, arc));
        }
      ),
      { numRuns: 100 }
    );
  });
});

import { forAll, legalMoveArbitrary } from './test-arbitraries.js';
import { planCarry } from './carry-plan.js';
import { phaseAt, airborneAt } from './carry-frame.js';

/** @type {import('./types.js').Move} */
const E7E5_QUIET = {
  from: 'e7',
  to: 'e5',
  piece: 'p',
  color: 'b',
  flags: 'n',
  san: 'e5',
  lan: 'e7e5'
};
/** @type {import('./types.js').Move} */
const CASTLE = {
  from: 'e1',
  to: 'g1',
  piece: 'k',
  color: 'w',
  flags: 'k',
  san: 'O-O',
  lan: 'e1g1'
};
const HANDS = /** @type {const} */ (['left', 'right']);

describe('phaseAt', () => {
  it('at 500 ms the right hand reaches and the left hand grips (right hand moves)', () => {
    const plan = planCarry(E7E5_QUIET, { orientation: 'white' });
    expect(phaseAt(plan, 500)).toEqual({ left: 'grip', right: 'reach' });
  });

  it('at 1500 ms the moving hand is carrying', () => {
    const plan = planCarry(E7E5_QUIET, { orientation: 'white' });
    expect(phaseAt(plan, 1500).right).toBe('carry');
  });

  it('Property 4 (first half): for any move and time, each hand has exactly one phase', () => {
    // Feature: chess-bot-v3, Property 4: one phase per hand
    forAll(legalMoveArbitrary, ({ move }) => {
      const plan = planCarry(move, { orientation: 'white' });
      fc.assert(
        fc.property(fc.integer({ min: -100, max: plan.total + 100 }), (t) => {
          const p = phaseAt(plan, t);
          expect(typeof p.left).toBe('string');
          expect(typeof p.right).toBe('string');
        }),
        { numRuns: 20 }
      );
    });
  });
});

describe('Property 10: airborne count', () => {
  // Feature: chess-bot-v3, Property 10: pieces in the air
  it('castling never has two pieces in the air', () => {
    const plan = planCarry(CASTLE, { orientation: 'white' });
    for (let t = 0; t <= plan.total; t += 10) {
      expect(airborneAt(plan, t)).toBeLessThanOrEqual(1);
    }
  });

  it('small boards never have two pieces in the air', () => {
    forAll(legalMoveArbitrary, ({ move }) => {
      const plan = planCarry(move, { orientation: 'white', small: true });
      for (let t = 0; t <= plan.total; t += 20) {
        expect(airborneAt(plan, t)).toBeLessThanOrEqual(1);
      }
    });
  });

  it('desktop plans never have more than two pieces in the air', () => {
    forAll(legalMoveArbitrary, ({ move }) => {
      const plan = planCarry(move, { orientation: 'white' });
      for (let t = 0; t <= plan.total; t += 20) {
        expect(airborneAt(plan, t)).toBeLessThanOrEqual(2);
      }
    });
  });
});

import { frameAt } from './carry-frame.js';
import { gripAnchors } from './geometry.js';

describe('frameAt', () => {
  it('at t = 0 the moving hand and the resting hand are both on their grips', () => {
    const plan = planCarry(E7E5_QUIET, { orientation: 'white' });
    const f = frameAt(plan, 0);
    const grips = gripAnchors(0.32);
    expect(f.hands.right.pos.u).toBeCloseTo(grips.right.u, 9);
    expect(f.hands.right.pos.v).toBeCloseTo(grips.right.v, 9);
    expect(f.hands.left.pos).toEqual(grips.left);
    expect(f.pieces).toEqual([]);
  });

  it('Property 3: hand width is 1.0 at rest and at most 0.9 in motion, times 0.85 on small boards', () => {
    // Feature: chess-bot-v3, Property 3: hand width
    forAll(legalMoveArbitrary, ({ move }) => {
      for (const small of [false, true]) {
        const plan = planCarry(move, { orientation: 'white', small });
        const scale = small ? 0.85 : 1;
        for (let t = 0; t <= plan.total; t += 50) {
          const f = frameAt(plan, t);
          for (const hand of HANDS) {
            const phase = f.hands[hand].phase;
            const w = f.hands[hand].width;
            if (IN_MOTION_PHASES.includes(phase)) {
              expect(w).toBeLessThanOrEqual(0.9 * scale + 1e-9);
            } else {
              expect(w).toBeCloseTo(1.0 * scale, 9);
            }
          }
        }
      }
    });
  });

  it('Property 4 (second half): finite values, contiguous segments, and rest at the end with nothing airborne', () => {
    // Feature: chess-bot-v3, Property 4: frame is finite and ends at rest
    forAll(legalMoveArbitrary, ({ move }) => {
      const plan = planCarry(move, { orientation: 'white' });
      for (const hand of HANDS) {
        const segs = plan.segments[hand];
        for (let i = 1; i < segs.length; i++)
          expect(segs[i].start).toBe(segs[i - 1].end);
      }
      const f = frameAt(plan, plan.total + 200);
      for (const hand of HANDS) {
        expect(Number.isFinite(f.hands[hand].pos.u)).toBe(true);
        expect(Number.isFinite(f.hands[hand].pos.v)).toBe(true);
        expect(f.hands[hand].phase).toBe('grip');
      }
      expect(f.pieces).toEqual([]);
    });
  });
});

const IN_MOTION_PHASES = [
  'reach',
  'grasp_lift',
  'carry',
  'place',
  'pluck',
  'carry_off'
];

import {
  lookAt,
  headGazeAt,
  wristAngle,
  dueHooks,
  lookFromSquare
} from './carry-frame.js';

describe('eyes, head and wrist', () => {
  it('wristAngle clamps to ±35 degrees', () => {
    expect(wristAngle(50)).toBe(35);
    expect(wristAngle(-50)).toBe(-35);
    expect(wristAngle(10)).toBe(10);
  });

  it('dueHooks returns the hide at 780 and the reveal at 1842 for the window [780, 1842], in order', () => {
    const plan = planCarry(E7E5_QUIET, { orientation: 'white' });
    const due = dueHooks(plan, 780, 1842);
    expect(due.map((h) => [h.type, h.at])).toEqual([
      ['hide', 780],
      ['reveal', 1842]
    ]);
    expect(dueHooks(plan, 0, 779)).toEqual([]);
  });

  it('lookFromSquare(h1).x is 7/8 of the route value (7 - 3.5) / 3.5 for the h file', () => {
    expect(lookFromSquare('h1', 'white').x).toBeCloseTo(
      (7 / 8) * ((7 - 3.5) / 3.5),
      12
    );
  });

  it('Property 13 (second half): during a carry, the pupils equal the carried piece look at t + 200', () => {
    // Feature: chess-bot-v3, Property 13: pupils lead the carried piece
    const plan = planCarry(E7E5_QUIET, { orientation: 'white' });
    for (const t of [1100, 1300, 1500]) {
      const piece = frameAt(plan, t + 200).pieces[0];
      const cell = { x: Math.floor(piece.u), y: Math.floor(piece.v) };
      const look = lookAt(plan, t);
      expect(look.x).toBeCloseTo(
        lookFromSquare(`${'abcdefgh'[cell.x]}${8 - cell.y}`, 'white').x,
        9
      );
    }
    expect(headGazeAt(plan, 1300).x).toBeCloseTo(
      lookAt(plan, 1300).x * 0.5,
      12
    );
  });
});
