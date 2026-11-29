/** @param {import('chess.js').Chess} game @param {string | null | undefined} uci */
export function isLegalUci(game, uci) {
  const promotion = uci?.[4] ?? '';
  return game
    .moves({ verbose: true })
    .some(
      (move) =>
        move.from === uci?.slice(0, 2) &&
        move.to === uci?.slice(2, 4) &&
        (move.promotion ?? '') === promotion
    );
}
