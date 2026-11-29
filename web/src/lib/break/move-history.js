/** @typedef {{ ply: number, san: string, color: 'w' | 'b', from: string, to: string, before: string, after: string }} TimelineMove */
/** @typedef {{ moves: TimelineMove[], positions: string[] }} MoveTimeline */
/** @typedef {{ number: number, white: { ply: number, san: string } | null, black: { ply: number, san: string } | null }} MoveRow */

/** @param {string} initialFen @param {import('chess.js').Move[]} verboseMoves @returns {MoveTimeline} */
export function buildTimeline(initialFen, verboseMoves = []) {
  const moves = verboseMoves.map((move, index) => ({
    ply: index + 1,
    san: move.san,
    color: move.color,
    from: move.from,
    to: move.to,
    before: move.before,
    after: move.after
  }));
  return {
    moves,
    positions: [initialFen, ...moves.map((move) => move.after)]
  };
}

/** @param {Array<{ san: string, color: 'w' | 'b' }>} verboseMoves @returns {MoveRow[]} */
export function buildMoveRows(verboseMoves = []) {
  /** @type {MoveRow[]} */
  const rows = [];
  verboseMoves.forEach((move, index) => {
    const ply = index + 1;
    const entry = { ply, san: move.san };
    if (move.color === 'w') {
      rows.push({ number: Math.ceil(ply / 2), white: entry, black: null });
    } else {
      const row = rows.at(-1);
      if (row) row.black = entry;
    }
  });
  return rows;
}

/** @param {MoveTimeline} timeline @param {number | null} reviewPly @returns {string} */
export function timelinePosition(timeline, reviewPly) {
  if (reviewPly == null) {
    return timeline.positions.at(-1) ?? timeline.positions[0] ?? '';
  }
  const ply = Math.max(0, Math.min(reviewPly, timeline.positions.length - 1));
  return timeline.positions[ply] ?? timeline.positions[0] ?? '';
}
