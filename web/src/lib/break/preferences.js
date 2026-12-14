import { DEFAULT_DIFFICULTY_ID, getDifficulty } from './engine-config.js';

export const BOT_PREFERENCES_KEY = 'counterspell.break-bot.preferences.v1';

/** @typedef {{ color: 'w' | 'b', difficulty: string }} BotPreferences */
/** @typedef {{ getItem?: (key: string) => string | null, setItem?: (key: string, value: string) => void }} PreferenceStorage */

/** @returns {BotPreferences} */
const defaults = () => ({ color: 'w', difficulty: DEFAULT_DIFFICULTY_ID });

/** @param {PreferenceStorage | Storage | null | undefined} storage @returns {BotPreferences} */
export function loadBotPreferences(storage) {
  const result = defaults();
  try {
    const raw = storage?.getItem?.(BOT_PREFERENCES_KEY);
    if (!raw) return result;
    const saved = JSON.parse(raw);
    if (saved?.color === 'w' || saved?.color === 'b')
      result.color = saved.color;
    if (
      typeof saved?.difficulty === 'string' &&
      getDifficulty(saved.difficulty).id === saved.difficulty
    ) {
      result.difficulty = saved.difficulty;
    }
    return result;
  } catch {
    return result;
  }
}

/** @param {BotPreferences} preferences @param {PreferenceStorage | Storage | null | undefined} storage */
export function saveBotPreferences({ color, difficulty }, storage) {
  try {
    storage?.setItem?.(
      BOT_PREFERENCES_KEY,
      JSON.stringify({
        color: color === 'b' ? 'b' : 'w',
        difficulty: getDifficulty(difficulty).id
      })
    );
    return true;
  } catch {
    return false;
  }
}
