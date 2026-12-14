export const DEFAULT_DIFFICULTY_ID = 'intermediate';

/** @typedef {{ id: string, label: string, targetElo: number, movetimeMs: number }} DifficultyLevel */

/** @type {readonly DifficultyLevel[]} */
export const DIFFICULTY_LEVELS = Object.freeze([
  Object.freeze({
    id: 'beginner',
    label: 'Beginner',
    targetElo: 1320,
    movetimeMs: 50
  }),
  Object.freeze({
    id: 'easy',
    label: 'Easy',
    targetElo: 1600,
    movetimeMs: 75
  }),
  Object.freeze({
    id: 'intermediate',
    label: 'Intermediate',
    targetElo: 1900,
    movetimeMs: 120
  }),
  Object.freeze({
    id: 'advanced',
    label: 'Advanced',
    targetElo: 2200,
    movetimeMs: 200
  }),
  Object.freeze({
    id: 'expert',
    label: 'Expert',
    targetElo: 2600,
    movetimeMs: 300
  }),
  Object.freeze({
    id: 'master',
    label: 'Master',
    targetElo: 3190,
    movetimeMs: 450
  })
]);

export const STOCKFISH_ASSET_MANIFEST = Object.freeze({
  version: '19.0.1',
  workerUrl: '/break/stockfish/v19.0.1/stockfish-19-lite-single.js',
  wasmUrl: '/break/stockfish/v19.0.1/stockfish-19-lite-single.wasm',
  license: 'GPL-3.0-only',
  noticeUrl: '/break/stockfish/v19.0.1/SOURCE.md',
  sourceUrl: 'https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.1',
  correspondingSourceUrl: 'https://github.com/nmrugg/stockfish.js/tree/v19.0.1',
  byteSizes: Object.freeze({
    'stockfish-19-lite-single.js': 28230,
    'stockfish-19-lite-single.wasm': 1845971
  }),
  sha256: Object.freeze({
    'stockfish-19-lite-single.js':
      'ccb130d7ff29408531c47d859a49f91d59d4f482d05a53eb1a3231a4f624c91a',
    'stockfish-19-lite-single.wasm':
      'ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de'
  })
});

/** @param {string | undefined} id @returns {DifficultyLevel} */
export function getDifficulty(id) {
  return (
    DIFFICULTY_LEVELS.find((level) => level.id === id) ??
    DIFFICULTY_LEVELS.find((level) => level.id === DEFAULT_DIFFICULTY_ID) ??
    DIFFICULTY_LEVELS[0]
  );
}

/** @param {DifficultyLevel | string | undefined} difficulty */
export function uciSetupCommands(difficulty) {
  const level = getDifficulty(
    typeof difficulty === 'string'
      ? difficulty
      : (difficulty?.id ?? DEFAULT_DIFFICULTY_ID)
  );
  return [
    'setoption name Hash value 16',
    'setoption name UCI_LimitStrength value true',
    `setoption name UCI_Elo value ${level.targetElo}`
  ];
}
