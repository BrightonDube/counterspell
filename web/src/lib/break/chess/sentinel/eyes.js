// Pupil geometry for the Skull Sentinel. Pure functions only: the SVG markup lives in
// SkullSentinel.svelte, and it draws the positions computed here on the 512 x 512 raster.

import { lookFromSquare } from './carry-frame.js';

export { lookFromSquare };

/** Eye sockets on the 512 x 512 skull raster (centre and radii in pixels). */
export const SOCKETS = {
  left: { cx: 135, cy: 252, rx: 23, ry: 26 },
  right: { cx: 306, cy: 267, rx: 25, ry: 30 }
};

/** Rest height of the pupils: low in the sockets. */
export const REST_LOOK_Y = 0.7;

/** Pupil radius as a share of the smaller socket radius. */
const PUPIL_RADIUS_SHARE = 0.42;

/**
 * How far the pupil centre may travel, as a share of each socket radius. A centre inside this
 * scaled ellipse keeps the whole pupil (radius 0.42 of the smaller socket radius) inside the socket.
 * The worst case is a centre at norm sqrt(2) * 0.4, about 0.566, and 0.566 + 0.42 < 1.
 */
const TRAVEL_SHARE = 0.4;

/**
 * Clamp a number to [lo, hi].
 * @param {number} x
 * @param {number} lo
 * @param {number} hi
 * @returns {number}
 */
function clampTo(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x));
}

/**
 * Rest look for a gaze value. The gaze runs -1 (far left) to 1 (far right) and is clamped.
 * @param {number} gaze
 * @returns {{x: number, y: number}}
 */
export function restLook(gaze) {
  return { x: clampTo(Number(gaze) || 0, -1, 1) * 0.35, y: REST_LOOK_Y };
}

/**
 * The vertical pupil look for a move: the row of its destination square.
 * @param {{from: string, to: string} | null | undefined} move
 * @param {'white'|'black'} orientation
 * @returns {number | null} null when there is no move
 */
export function gazeYFromMove(move, orientation = 'white') {
  if (!move) return null;
  return lookFromSquare(move.to, orientation).y;
}

/**
 * Pupil centres and radius on the raster. The centre moves by x and by (y - 0.5) of the socket
 * radius, both scaled by TRAVEL_SHARE, so the whole pupil stays inside its socket.
 * @param {{x: number, y: number}} look x in [-1, 1], y in [0, 1]
 * @returns {{left: {cx: number, cy: number}, right: {cx: number, cy: number}, r: number}}
 */
export function pupilOffsets(look) {
  const x = clampTo(Number(look?.x) || 0, -1, 1);
  const y = clampTo(Number(look?.y ?? REST_LOOK_Y), 0, 1);
  /**
   * @param {{cx: number, cy: number, rx: number, ry: number}} socket
   * @returns {{cx: number, cy: number}}
   */
  const place = (socket) => ({
    cx: socket.cx + x * TRAVEL_SHARE * socket.rx,
    cy: socket.cy + (2 * y - 1) * TRAVEL_SHARE * socket.ry
  });
  const r = PUPIL_RADIUS_SHARE * Math.min(SOCKETS.left.rx, SOCKETS.left.ry);
  return { left: place(SOCKETS.left), right: place(SOCKETS.right), r };
}
