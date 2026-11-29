import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';

import {
  buildMoveRows,
  buildTimeline,
  timelinePosition
} from './move-history.js';

const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function gameWithMoves(/** @type {string[]} */ moves) {
  const game = new Chess();
  for (const move of moves) game.move(move);
  return game;
}

describe('move timeline', () => {
  it('keeps every SAN move and exact historical position', () => {
    const game = gameWithMoves(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6']);
    const timeline = buildTimeline(startFen, game.history({ verbose: true }));

    expect(timeline.moves.map((move) => move.san)).toEqual([
      'e4',
      'e5',
      'Nf3',
      'Nc6',
      'Bb5',
      'a6'
    ]);
    expect(timeline.positions).toHaveLength(7);
    expect(timeline.positions[0]).toBe(startFen);
    expect(timeline.positions.at(-1)).toBe(game.fen());
    expect(timelinePosition(timeline, null)).toBe(game.fen());
    expect(timelinePosition(timeline, 2)).toContain(' w ');
    expect(timelinePosition(timeline, 0)).toBe(startFen);
  });

  it('groups SAN into numbered White/Black rows', () => {
    const game = gameWithMoves(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6']);
    const rows = buildMoveRows(game.history({ verbose: true }));
    expect(rows).toEqual([
      { number: 1, white: { ply: 1, san: 'e4' }, black: { ply: 2, san: 'e5' } },
      {
        number: 2,
        white: { ply: 3, san: 'Nf3' },
        black: { ply: 4, san: 'Nc6' }
      },
      { number: 3, white: { ply: 5, san: 'Bb5' }, black: { ply: 6, san: 'a6' } }
    ]);
  });

  it('preserves a row with only a White move at the live edge', () => {
    const game = gameWithMoves(['e4']);
    expect(buildMoveRows(game.history({ verbose: true }))).toEqual([
      { number: 1, white: { ply: 1, san: 'e4' }, black: null }
    ]);
  });
});
