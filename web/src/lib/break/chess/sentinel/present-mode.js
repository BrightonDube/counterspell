// Chooses how the bot's move is shown: a carry with hands, a snap, a plain slide, or no
// board change while the user reviews history. Pure function: no DOM, no clock, no Svelte.

import { capturedSquare, chooseHand } from './carry-plan.js';

/**
 * @typedef {{ reviewing: boolean, reducedMotion: boolean, reactionAllowed: boolean,
 *   handsAvailable: boolean, spriteReady: boolean, boardMeasured: boolean }} PresentInputs
 * @typedef {{ type: 'clear', square: string } | { type: 'reveal' } |
 *   { type: 'hand_at', hand: 'left' | 'right', square: string, ms: number } | { type: 'hand_grip' }} SnapStep
 */

/** How long the moving hand shows on the destination square in snap mode, in milliseconds. */
const SNAP_HAND_MS = 400;

/**
 * Decide how to present a bot move. The first matching rule wins:
 * 1. reviewing: no board change.
 * 2. reduced motion (or reactions not allowed): snap, with a static hand beat when hands exist.
 * 3. hands unavailable or the board not measured: slide, the existing setPosition path.
 * 4. sprite not ready: snap with no hand.
 * 5. otherwise carry, with the plan.
 *
 * @param {PresentInputs} inputs
 * @param {import('./types.js').Move} move
 * @param {import('./types.js').CarryPlan | null} plan the carry plan for this move (from planCarry)
 * @param {'white'|'black'} [orientation]
 * @returns {{mode: 'review'} | {mode: 'slide'} | {mode: 'carry', plan: import('./types.js').CarryPlan} | {mode: 'snap', steps: SnapStep[]}}
 */
export function resolvePresentation(inputs, move, plan, orientation = 'white') {
  if (inputs.reviewing) return { mode: 'review' };

  if (inputs.reducedMotion || !inputs.reactionAllowed) {
    /** @type {SnapStep[]} */
    const steps = [];
    const captured = capturedSquare(move);
    if (captured) steps.push({ type: 'clear', square: captured });
    steps.push({ type: 'reveal' });
    if (inputs.handsAvailable) {
      steps.push({
        type: 'hand_at',
        hand: chooseHand(move, orientation),
        square: move.to,
        ms: SNAP_HAND_MS
      });
      steps.push({ type: 'hand_grip' });
    }
    return { mode: 'snap', steps };
  }

  if (!inputs.handsAvailable || !inputs.boardMeasured || !plan)
    return { mode: 'slide' };

  if (!inputs.spriteReady) {
    /** @type {SnapStep[]} */
    const steps = [];
    const captured = capturedSquare(move);
    if (captured) steps.push({ type: 'clear', square: captured });
    steps.push({ type: 'reveal' });
    return { mode: 'snap', steps };
  }

  return { mode: 'carry', plan };
}
