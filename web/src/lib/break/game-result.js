/**
 * @param {import('chess.js').Chess} game
 * @param {'w' | 'b'} userColor
 * @returns {{ outcome: 'win' | 'loss' | 'draw', reason: string } | null}
 */
export function terminalResult(game, userColor) {
  if (game.isCheckmate()) {
    return {
      outcome: game.turn() === userColor ? 'loss' : 'win',
      reason: 'Checkmate.'
    };
  }
  if (game.isStalemate()) return { outcome: 'draw', reason: 'Stalemate.' };
  if (game.isThreefoldRepetition()) {
    return { outcome: 'draw', reason: 'Threefold repetition.' };
  }
  if (game.isInsufficientMaterial()) {
    return { outcome: 'draw', reason: 'Insufficient material.' };
  }
  if (game.isDrawByFiftyMoves()) {
    return { outcome: 'draw', reason: 'Fifty-move rule.' };
  }
  if (game.isDraw()) return { outcome: 'draw', reason: 'Draw.' };
  return null;
}
