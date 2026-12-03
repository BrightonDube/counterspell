// Layout and wiring checks for the chess pages. They read the route sources, so a change to the
// overlap variable, the slot sizes or the hands' render conditions fails here.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));

const bot = readFileSync(resolve(here, './bot/+page.svelte'), 'utf8');
const puzzle = readFileSync(resolve(here, './puzzle/+page.svelte'), 'utf8');
const skull = readFileSync(
  resolve(here, '../../lib/break/chess/SkullSentinel.svelte'),
  'utf8'
);

/**
 * The text of the first CSS rule whose selector starts with `selector {`.
 * @param {string} source
 * @param {string} selector
 */
function ruleBody(source, selector) {
  const start = source.indexOf(`${selector} {`);
  if (start < 0) return '';
  return source.slice(start, source.indexOf('}', start));
}

describe('bot route layout', () => {
  it('makes the board shell the positioning context for the hands', () => {
    expect(ruleBody(bot, '.board-shell')).toContain('position: relative');
  });

  it('overlaps the skull onto the rail by --skull-overlap, above the board', () => {
    const wrap = ruleBody(bot, '.skull-wrap');
    expect(wrap).toContain('z-index: 2');
    expect(wrap).toContain('margin-bottom: calc(-1 * var(--skull-overlap))');
  });

  it('keeps the 9 rem slot, 7 rem under 420 px, and 13 rem for the large variant', () => {
    expect(ruleBody(bot, '.skull-wrap')).toContain('height: 9rem');
    expect(bot).toContain('height: 7rem');
    expect(skull).toContain('width: 13rem');
  });

  it('renders the hands only while playing or after an outcome', () => {
    const at = bot.indexOf('<SentinelHands');
    const gate = bot.lastIndexOf('{#if', at);
    expect(bot.slice(gate, at)).toContain('(playing || outcome)');
  });

  it('passes the motion state to the skull', () => {
    expect(bot).toContain("motion={motion.running ? 'on' : 'off'}");
  });
});

describe('puzzle route layout and idle grip', () => {
  it('renders the hands only while the puzzle is playing', () => {
    const at = puzzle.indexOf('<SentinelHands');
    expect(at).toBeGreaterThan(-1);
    const gate = puzzle.lastIndexOf('{#if', at);
    expect(puzzle.slice(gate, at)).toContain(
      "puzzleState?.status === 'playing'"
    );
  });

  it('renders nothing when the daily puzzle fails to load', () => {
    // Both the skull and the hands sit behind the playing condition, so with no puzzle state
    // neither is mounted.
    const skullAt = puzzle.indexOf('<SkullSentinel');
    const gate = puzzle.lastIndexOf('{#if', skullAt);
    expect(puzzle.slice(gate, skullAt)).toContain(
      "puzzleState?.status === 'playing'"
    );
  });

  it('keeps the board shell as the hands container with position relative', () => {
    expect(ruleBody(puzzle, '.board-shell')).toContain('position: relative');
  });
});
