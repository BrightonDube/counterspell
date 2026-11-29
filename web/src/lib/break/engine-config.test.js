import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  DIFFICULTY_LEVELS,
  getDifficulty,
  STOCKFISH_ASSET_MANIFEST,
  uciSetupCommands
} from './engine-config.js';

const assetPath = (/** @type {string} */ name) =>
  resolve(process.cwd(), 'static/break/stockfish/v19.0.1', name);
const sha256 = (/** @type {string} */ name) =>
  createHash('sha256')
    .update(readFileSync(assetPath(name)))
    .digest('hex');

describe('Stockfish difficulty profiles', () => {
  it('provides six ordered, genuinely distinct bounded levels', () => {
    expect(DIFFICULTY_LEVELS.map((level) => level.id)).toEqual([
      'beginner',
      'easy',
      'intermediate',
      'advanced',
      'expert',
      'master'
    ]);
    expect(DIFFICULTY_LEVELS.map((level) => level.label)).toEqual([
      'Beginner',
      'Easy',
      'Intermediate',
      'Advanced',
      'Expert',
      'Master'
    ]);
    expect(DIFFICULTY_LEVELS.map((level) => level.targetElo)).toEqual([
      1320, 1600, 1900, 2200, 2600, 3190
    ]);
    expect(DIFFICULTY_LEVELS.map((level) => level.movetimeMs)).toEqual([
      50, 75, 120, 200, 300, 450
    ]);
    expect(
      new Set(DIFFICULTY_LEVELS.map((level) => level.targetElo)).size
    ).toBe(6);
    for (const level of DIFFICULTY_LEVELS) {
      expect(level.movetimeMs).toBeGreaterThanOrEqual(25);
      expect(level.movetimeMs).toBeLessThanOrEqual(500);
      expect(level.targetElo).toBeGreaterThanOrEqual(1320);
      expect(level.targetElo).toBeLessThanOrEqual(3190);
    }
  });

  it('uses Stockfish UCI target-Elo controls rather than invented ratings', () => {
    expect(uciSetupCommands(DIFFICULTY_LEVELS[0])).toEqual([
      'setoption name Hash value 16',
      'setoption name UCI_LimitStrength value true',
      'setoption name UCI_Elo value 1320'
    ]);
  });

  it('restores intermediate for missing or invalid stored levels', () => {
    expect(getDifficulty(undefined).id).toBe('intermediate');
    expect(getDifficulty('grandmaster').id).toBe('intermediate');
    expect(getDifficulty('master').id).toBe('master');
  });
});

describe('pinned Stockfish assets', () => {
  it('records the pinned build, source and license obligations', () => {
    expect(STOCKFISH_ASSET_MANIFEST).toMatchObject({
      version: '19.0.1',
      workerUrl: '/break/stockfish/v19.0.1/stockfish-19-lite-single.js',
      wasmUrl: '/break/stockfish/v19.0.1/stockfish-19-lite-single.wasm',
      license: 'GPL-3.0-only'
    });
    expect(STOCKFISH_ASSET_MANIFEST.sourceUrl).toContain('stockfish.js');
    expect(STOCKFISH_ASSET_MANIFEST.sourceUrl).toContain('19.0.1');
    expect(STOCKFISH_ASSET_MANIFEST.correspondingSourceUrl).toContain(
      'stockfish'
    );
  });

  it('vends the exact pinned upstream files', () => {
    for (const [name, expected] of Object.entries(
      STOCKFISH_ASSET_MANIFEST.sha256
    )) {
      expect(readFileSync(assetPath(name)).length).toBe(
        STOCKFISH_ASSET_MANIFEST.byteSizes[
          /** @type {keyof typeof STOCKFISH_ASSET_MANIFEST.byteSizes} */ (name)
        ]
      );
      expect(sha256(name)).toBe(expected);
    }
  });
});
