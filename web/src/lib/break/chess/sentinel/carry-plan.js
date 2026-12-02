// Turns one chess.js move into a timed carry plan for the Skull Sentinel hands.
// Pure functions only: no DOM, no clock, no Svelte.

/** Piece symbol used by the board sprites, e.g. ('b', 'q') -> 'bq'. */
export function pieceSymbol(color, type) {
	return `${color}${type}`;
}

/**
 * The square of the piece removed by a move, or null when nothing is captured.
 * En passant removes the pawn beside the landing square, on the origin rank.
 * @param {{from: string, to: string, flags: string}} move
 */
export function capturedSquare(move) {
	if (move.flags.includes('e')) return `${move.to[0]}${move.from[1]}`;
	if (move.flags.includes('c')) return move.to;
	return null;
}

/**
 * Rook start and end squares for a castling move, or null for other moves.
 * @param {{color: 'w'|'b', flags: string}} move
 * @returns {{from: string, to: string} | null}
 */
export function castleRook(move) {
	if (move.flags.includes('k')) {
		return move.color === 'w' ? { from: 'h1', to: 'f1' } : { from: 'h8', to: 'f8' };
	}
	if (move.flags.includes('q')) {
		return move.color === 'w' ? { from: 'a1', to: 'd1' } : { from: 'a8', to: 'd8' };
	}
	return null;
}

/**
 * Classify a move by its chess.js flags.
 * @returns {'quiet'|'capture'|'en_passant'|'castle'|'promotion'|'promotion_capture'}
 */
export function moveKind(move) {
	const f = move.flags;
	if (f.includes('p')) return f.includes('c') ? 'promotion_capture' : 'promotion';
	if (f.includes('k') || f.includes('q')) return 'castle';
	if (f.includes('e')) return 'en_passant';
	if (f.includes('c')) return 'capture';
	return 'quiet';
}
