<script>
  import { Chess } from 'chess.js';
  import { onDestroy, onMount } from 'svelte';
  import '#lib/break/chess/chessboard-css.js';
  import { mountThemedBoard } from '#lib/break/chess/theme.js';
  import SkullSentinel from '#lib/break/chess/SkullSentinel.svelte';
  import SentinelHands from '#lib/break/chess/sentinel/SentinelHands.svelte';
  import { createBoardGeometry } from '#lib/break/chess/sentinel/board-geometry.svelte.js';
  import { createCarryRunner } from '#lib/break/chess/sentinel/carry-runner.svelte.js';
  import { planCarry } from '#lib/break/chess/sentinel/carry-plan.js';
  import {
    handArt,
    HANDS_MODE
  } from '#lib/break/chess/sentinel/hand-assets.js';
  import { createMotion } from '#lib/break/chess/sentinel/motion.js';
  import { PREVIEW_MOVES } from './preview-data.js';

  // One fixed position and one legal move from it, played through the same carry modules as
  // the bot route.
  const entry = PREVIEW_MOVES[0];
  const previewGame = new Chess(entry.fen);
  const previewMove = previewGame.move({
    from: entry.uci.slice(0, 2),
    to: entry.uci.slice(2, 4)
  });
  const plan = planCarry(previewMove, { orientation: 'white', small: false });

  /** @type {HTMLDivElement | undefined} */
  let boardEl = $state();
  /** @type {HTMLDivElement | undefined} */
  let shellEl = $state();
  /** @type {import('cm-chessboard').Chessboard | undefined} */
  let board;
  const geometry = createBoardGeometry(
    () => boardEl,
    () => shellEl
  );
  const motion = createMotion(() => shellEl);
  const carry = createCarryRunner();
  const handsArt = handArt(HANDS_MODE);

  /** @param {{type: string, square?: string, symbol?: string}} hook */
  function applyHook(hook) {
    if (hook.square === undefined) return;
    if (hook.type === 'hide' || hook.type === 'clear')
      board?.setPiece(hook.square, null, false);
    else if (hook.type === 'place')
      board?.setPiece(hook.square, hook.symbol, false);
    else if (hook.type === 'reveal')
      board?.setPosition(previewGame.fen(), false);
  }

  onMount(async () => {
    if (!boardEl) return;
    const mounted = await mountThemedBoard(boardEl, entry.fen, 'w');
    board = mounted.board;
    carry.play(plan, { orientation: 'white', small: false, applyHook });
  });

  onDestroy(() => carry.cancel());
</script>

<main class="hands-preview">
  <h1>Hand motion preview (development only)</h1>
  <p>Plays {entry.uci} from a fixed position. Not linked from the site.</p>
  <div class="preview-shell" bind:this={shellEl}>
    <div
      bind:this={boardEl}
      class="break-board"
      role="img"
      aria-label="Chessboard"
    ></div>
    <SkullSentinel state="watching" motion={motion.running ? 'on' : 'off'} />
    {#if handsArt && geometry.value}
      <SentinelHands
        geometry={geometry.value}
        art={handsArt}
        frame={carry.frame}
        orientation="white"
        motion={motion.running ? 'on' : 'off'}
      />
    {/if}
  </div>
</main>

<style>
  .preview-shell {
    position: relative;
    max-width: 40rem;
    margin-top: 1rem;
  }
</style>
