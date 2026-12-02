// Square-to-pixel and board-unit geometry for the Skull Sentinel hands.
// Board units: 1 unit = one square. Columns and rows run 0..7 from the top-left
// of the playable 8x8 area, as seen on screen.

/**
 * Map a square name to its on-screen cell.
 * orientation 'white': user plays White (a on the left, rank 8 at the top).
 * orientation 'black': board flipped (h on the left, rank 1 at the top).
 * @param {string} square e.g. 'e2'
 * @param {'white'|'black'} orientation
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
 * @returns {{u: number, v: number}}
 */
export function squareUnits(square, orientation = 'white') {
	const { col, row } = squareCell(square, orientation);
	return { u: col + 0.5, v: row + 0.5 };
}

/**
 * Centre of a square in pixels inside a rect ({left, top, width, height}).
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
 * @param {'white'|'black'} orientation
 * @param {number} handWidthUnits hand width in board units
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
