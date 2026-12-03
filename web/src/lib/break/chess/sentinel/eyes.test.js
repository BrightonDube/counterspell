import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  SOCKETS,
  gazeYFromMove,
  lookFromSquare,
  pupilOffsets,
  restLook
} from './eyes.js';

/**
 * Whether a point lies inside a socket ellipse (boundary included, with a small tolerance).
 * @param {{x: number, y: number}} point
 * @param {{cx: number, cy: number, rx: number, ry: number}} socket
 */
function insideSocket(point, socket) {
  const nx = (point.x - socket.cx) / socket.rx;
  const ny = (point.y - socket.cy) / socket.ry;
  return nx * nx + ny * ny <= 1 + 1e-9;
}

/**
 * The centre and 16 rim points of a pupil disc.
 * @param {{cx: number, cy: number}} centre
 * @param {number} r
 */
function pupilSamples(centre, r) {
  const points = [{ x: centre.cx, y: centre.cy }];
  for (let i = 0; i < 16; i++) {
    const angle = (2 * Math.PI * i) / 16;
    points.push({
      x: centre.cx + r * Math.cos(angle),
      y: centre.cy + r * Math.sin(angle)
    });
  }
  return points;
}

describe('restLook', () => {
  it('gives the rest look for a centre gaze', () => {
    const look = restLook(0.5);
    expect(look.x).toBeCloseTo(0.175, 10);
    expect(look.y).toBeCloseTo(0.7, 10);
  });

  it('clamps the gaze to [-1, 1]', () => {
    expect(restLook(9).x).toBeCloseTo(0.35, 10);
    expect(restLook(-9).x).toBeCloseTo(-0.35, 10);
  });
});

describe('gazeYFromMove', () => {
  it('is null when there is no move', () => {
    expect(gazeYFromMove(null, 'white')).toBeNull();
    expect(gazeYFromMove(undefined, 'white')).toBeNull();
  });

  it('is the look height of the destination square', () => {
    expect(gazeYFromMove({ from: 'e7', to: 'e5' }, 'white')).toBeCloseTo(
      lookFromSquare('e5', 'white').y,
      10
    );
  });
});

describe('lookFromSquare', () => {
  it('looks lower for squares further down the screen', () => {
    // On screen row 0 is the top rank (a8 for White); row 7 is the bottom rank.
    expect(lookFromSquare('a8', 'white').y).toBeLessThan(
      lookFromSquare('a1', 'white').y
    );
  });
});

describe('pupilOffsets', () => {
  it('puts the pupils at the socket centres for the centre look at rest height', () => {
    const offsets = pupilOffsets({ x: 0, y: 0.5 });
    expect(offsets.left.cx).toBeCloseTo(SOCKETS.left.cx, 10);
    expect(offsets.left.cy).toBeCloseTo(SOCKETS.left.cy, 10);
    expect(offsets.right.cx).toBeCloseTo(SOCKETS.right.cx, 10);
    expect(offsets.right.cy).toBeCloseTo(SOCKETS.right.cy, 10);
  });

  it('moves the right pupil right when the look is far right', () => {
    const offsets = pupilOffsets({ x: 1, y: 0.7 });
    expect(offsets.right.cx).toBeGreaterThan(SOCKETS.right.cx);
  });

  it('uses a radius of 0.42 times the smaller socket radius', () => {
    expect(pupilOffsets({ x: 0, y: 0.7 }).r).toBeCloseTo(0.42 * 23, 10);
  });

  // Feature: chess-bot-v3, Property 12: Pupils never paint bone
  it('keeps the centre and rim of each pupil inside its socket for any look', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1, max: 1, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (x, y) => {
          const offsets = pupilOffsets({ x, y });
          for (const side of /** @type {const} */ (['left', 'right'])) {
            const socket = SOCKETS[side];
            const centre = offsets[side];
            for (const point of pupilSamples(centre, offsets.r)) {
              expect(insideSocket(point, socket)).toBe(true);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
