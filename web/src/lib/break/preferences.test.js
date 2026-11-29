import { describe, expect, it, vi } from 'vitest';

import { loadBotPreferences, saveBotPreferences } from './preferences.js';

function storageWith(/** @type {string | null} */ value) {
  return {
    getItem: vi.fn(() => value),
    setItem: vi.fn(),
    removeItem: vi.fn()
  };
}

describe('bot preferences', () => {
  it('restores a valid saved color and difficulty', () => {
    const storage = storageWith('{"color":"b","difficulty":"expert"}');
    expect(loadBotPreferences(storage)).toEqual({
      color: 'b',
      difficulty: 'expert'
    });
  });

  it('falls back field-by-field for malformed values', () => {
    const storage = storageWith('{"color":"purple","difficulty":"impossible"}');
    expect(loadBotPreferences(storage)).toEqual({
      color: 'w',
      difficulty: 'intermediate'
    });
  });

  it('survives unavailable and malformed storage', () => {
    expect(loadBotPreferences(null)).toEqual({
      color: 'w',
      difficulty: 'intermediate'
    });
    expect(loadBotPreferences(storageWith('not json'))).toEqual({
      color: 'w',
      difficulty: 'intermediate'
    });
  });

  it('persists a compact schema and reports storage failures without throwing', () => {
    const storage = storageWith(null);
    expect(
      saveBotPreferences({ color: 'b', difficulty: 'master' }, storage)
    ).toBe(true);
    expect(storage.setItem).toHaveBeenCalledWith(
      'counterspell.break-bot.preferences.v1',
      '{"color":"b","difficulty":"master"}'
    );

    const failing = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(() => {
        throw new Error('quota');
      })
    };
    expect(
      saveBotPreferences({ color: 'w', difficulty: 'easy' }, failing)
    ).toBe(false);
  });
});
