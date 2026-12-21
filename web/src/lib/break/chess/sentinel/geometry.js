// Square-to-pixel and board-unit geometry for the Skull Sentinel hands.
// Board units: 1 unit = one square. Columns and rows run 0..7 from the top-left
// of the playable 8x8 area, as seen on screen.

/** @typedef {import('./types.js').Orientation} Orientation */

/**
 * Map a square name to its on-screen cell.
 * orientation 'white': user plays White (a on the left, rank 8 at the top).
 * orientation 'black': board flipped (h on the left, rank 1 at the top).
 * @param {string} square e.g. 'e2'
 * @param {Orientation} [orientation]
 * @returns {{col: number, row: number}}
 */
export function squareCell(square, orientation = 'white') {
  if (typeof square !== 'string' || !/^[a-h][1-8]$/.test(square)) {
    throw new RangeError(`Invalid square: ${square}`);
  }
  const fileIndex = square.charCodeAt(0) - 97;
  const rankIndex = Number(square[1]);
  if (orientation === 'black') {
    return { col: 7 - fileIndex, row: rankIndex - 1 };
  }
  return { col: fileIndex, row: 8 - rankIndex };
}

/**
 * Centre of a square in board units (0..8 on both axes).
 * @param {string} square
 * @param {Orientation} [orientation]
 * @returns {{u: number, v: number}}
 */
/**
 * @param {string} square
 * @param {Orientation} [orientation]
 */
export function squareUnits(square, orientation = 'white') {
  const { col, row } = squareCell(square, orientation);
  return { u: col + 0.5, v: row + 0.5 };
}

/**
 * Centre of a square in pixels inside a rect ({left, top, width, height}).
 * @param {string} square
 * @param {{left: number, top: number, width: number, height: number}} rect
 * @param {Orientation} [orientation]
 * @returns {{x: number, y: number}}
 */
export function squarePoint(square, rect, orientation = 'white') {
  const sq = rect.width / 8;
  const { col, row } = squareCell(square, orientation);
  return {
    x: rect.left + (col + 0.5) * sq,
    y: rect.top + (row + 0.5) * sq
  };
}

/**
 * Where the moving hand hovers for a square: just right of the piece centre and
 * slightly above it. If the hand would run past the right edge of the board,
 * it mirrors to the left of the piece.
 * @param {string} square
 * @param {Orientation} [orientation]
 * @param {number} [handWidthUnits] hand width in board units
 * @returns {{u: number, v: number, mirrored: boolean}}
 */
export function hoverUnits(square, orientation = 'white', handWidthUnits = 1) {
  const { col, row } = squareCell(square, orientation);
  const centreU = col + 0.5;
  const centreV = row + 0.5;
  const rightU = centreU + 0.25;
  if (rightU + handWidthUnits / 2 > 8) {
    return { u: centreU - 0.25, v: centreV - 0.05, mirrored: true };
  }
  return { u: rightU, v: centreV - 0.05, mirrored: false };
}

/** Offset of each grip from the board centre, in board units (design N1). */
export const GRIP_OFFSET = 1.6;

/**
 * Hand width in board units. Pinch is 0.9, other poses 1.0. Small boards scale by 0.85.
 * @param {'grip'|'reach'|'pinch'|'release'} pose
 * @param {boolean} [small]
 * @returns {number}
 */
export function handWidthUnits(pose, small = false) {
  const base = pose === 'pinch' ? 0.9 : 1.0;
  return small ? base * 0.85 : base;
}

/**
 * Grip anchors on the top rail, in board units. The rail sits above row 0 (v < 0).
 * The fingertip point is at v = -rail/2, so it is always above the playable top edge.
 * Holds by construction for any rail >= 0. Property 16.
 * @param {number} railUnits rail height in board units
 * @returns {{left: {u: number, v: number}, right: {u: number, v: number}}}
 */
export function gripAnchors(railUnits) {
  return {
    left: { u: 4 - GRIP_OFFSET, v: -railUnits / 2 },
    right: { u: 4 + GRIP_OFFSET, v: -railUnits / 2 }
  };
}

/**
 * Measure the playable 8x8 rect of a mounted board, relative to its container.
 * All DOM reads happen here. Uses the cm-chessboard `rect.border-inner` child when
 * present, otherwise an inset of width/25 on each side.
 * @param {{getBoundingClientRect: () => any, querySelector?: (s: string) => any} | null | undefined} boardEl
 * @param {{getBoundingClientRect: () => any} | null | undefined} container
 * @returns {{rect: {left:number, top:number, width:number, height:number}, sq: number, rail: number} | null}
 */
export function measurePlayable(boardEl, container) {
  if (!boardEl) return null;
  const boardBox = boardEl.getBoundingClientRect();
  if (!boardBox || !(boardBox.width > 0)) return null;
  const origin = container
    ? container.getBoundingClientRect()
    : { left: 0, top: 0 };
  const inner =
    typeof boardEl.querySelector === 'function'
      ? boardEl.querySelector('rect.border-inner')
      : null;
  let box;
  if (inner) {
    const r = inner.getBoundingClientRect();
    box = { left: r.left, top: r.top, width: r.width, height: r.height };
  } else {
    const inset = boardBox.width / 25;
    box = {
      left: boardBox.left + inset,
      top: boardBox.top + inset,
      width: boardBox.width - 2 * inset,
      height: boardBox.height - 2 * inset
    };
  }
  const rect = {
    left: box.left - origin.left,
    top: box.top - origin.top,
    width: box.width,
    height: box.height
  };
  const sq = rect.width / 8;
  return { rect, sq, rail: sq * 0.35 };
}
