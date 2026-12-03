<script>
  import AppShell from '../../../lib/shell/AppShell.svelte';
  import { resolve } from '$app/paths';
  import { onDestroy, onMount, tick } from 'svelte';
  import { Chess } from 'chess.js';
  import '#lib/break/chess/chessboard-css.js';
  import {
    clearLastMove,
    mountThemedBoard,
    setBoardOrientation,
    showLastMove
  } from '#lib/break/chess/theme.js';
  import SkullSentinel from '#lib/break/chess/SkullSentinel.svelte';
  import { createCarryRunner } from '#lib/break/chess/sentinel/carry-runner.svelte.js';
  import { createBoardGeometry } from '#lib/break/chess/sentinel/board-geometry.svelte.js';
  import { planCarry } from '#lib/break/chess/sentinel/carry-plan.js';
  import { resolvePresentation } from '#lib/break/chess/sentinel/present-mode.js';
  import {
    handArt,
    HANDS_MODE
  } from '#lib/break/chess/sentinel/hand-assets.js';
  import SentinelHands from '#lib/break/chess/sentinel/SentinelHands.svelte';
  import { createMotion } from '#lib/break/chess/sentinel/motion.js';
  import { lookFromSquare } from '#lib/break/chess/sentinel/eyes.js';
  import MoveHistory from '#lib/break/MoveHistory.svelte';
  import { saveScore } from '#lib/break/api.js';
  import { session } from '#lib/auth/session.svelte.js';
  import BotWorker from '#lib/break/bot.worker.js?worker';
  import { BotEngine, MinimaxWorkerClient } from '#lib/break/bot-engine.js';
  import {
    DIFFICULTY_LEVELS,
    getDifficulty
  } from '#lib/break/engine-config.js';
  import {
    buildMoveRows,
    buildTimeline,
    timelinePosition
  } from '#lib/break/move-history.js';
  import {
    loadBotPreferences,
    saveBotPreferences
  } from '#lib/break/preferences.js';
  import { terminalResult } from '#lib/break/game-result.js';
  import { isLegalUci } from '#lib/break/legal.js';
  import { StockfishClient } from '#lib/break/stockfish-client.js';
  import Seo from '../../../lib/seo/Seo.svelte';

  const initialFen = new Chess().fen();

  /** @type {HTMLDivElement | undefined} */
  let boardEl = $state();
  /** @type {HTMLElement | undefined} */
  let boardColumnEl = $state();
  /** @type {HTMLDivElement | undefined} */
  let boardShellEl = $state();
  /** @type {HTMLElement | undefined} */
  let outcomeEl = $state();
  let game = new Chess();
  /** @type {import('cm-chessboard').Chessboard | undefined} */
  let board;
  /** @type {StockfishClient | undefined} */
  let stockfish;
  /** @type {MinimaxWorkerClient | undefined} */
  let fallback;
  /** @type {BotEngine | undefined} */
  let engine;
  /** @type {'w' | 'b'} */
  let selectedColor = $state('w');
  /** @type {'w' | 'b'} */
  let userColor = $state('w');
  let difficultyId = $state('intermediate');
  let activeDifficulty = $state(getDifficulty('intermediate'));
  let status = $state('Choose your side and start a game.');
  let statusLine = $state('White to move.');
  let playing = $state(false);
  let botThinking = $state(false);
  /** @type {'move' | 'capture' | 'check' | null} */
  let skullReaction = $state(null);
  let fallbackNote = $state('');
  let timeline = $state(buildTimeline(initialFen, []));
  /** @type {number | null} */
  let reviewPly = $state(null);
  /** @type {'win' | 'loss' | 'draw' | null} */
  let outcome = $state(null);
  let drawReason = $state('');
  let showOutcomeOverlay = $state(false);
  let seed = String(Date.now());
  let gameGeneration = 0;
  let requestSeq = 0;
  let scoreRecordedGeneration = -1;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let botTimer;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let reactionTimer;
  // The carry: the bot's hand moves its piece on the board, one frame at a time.
  const carry = createCarryRunner();
  const motion = createMotion(() => boardColumnEl);
  const geometry = createBoardGeometry(
    () => boardEl,
    () => boardShellEl
  );
  /** True from the start of a bot carry until the official position is revealed. */
  let carrying = $state(false);
  /** Where the pupils look after a user move (the destination square), or null for rest. */
  let userFocus = $state(/** @type {{x: number, y: number} | null} */ (null));
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let focusTimer;
  // Motion gate: a carry in progress ends at once when loops stop (tab hidden, off screen, or
  // reduced motion), so the board never waits on a frame that will not come.
  $effect(() => {
    if (carry.active && !motion.running) carry.finishNow();
  });
  const handsAvailable = handArt(HANDS_MODE) != null;
  /** Hand art for the current mode, or null when hands are off. */
  const handsArt = handArt(HANDS_MODE);
  /** The hand shown on a snapped move's destination, or null when no hand is showing. */
  let snapHand = $state(
    /** @type {{hand: 'left' | 'right', square: string} | null} */ (null)
  );
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let snapTimer;

  let moveRows = $derived(buildMoveRows(timeline.moves));
  let livePly = $derived(timeline.moves.length);
  let displayFen = $derived(timelinePosition(timeline, reviewPly));
  /** @type {'idle' | 'watching' | 'thinking' | 'move' | 'capture' | 'check' | 'victorious' | 'defeated' | 'draw'} */
  let skullState = $derived(
    outcome === 'win'
      ? 'defeated'
      : outcome === 'loss'
        ? 'victorious'
        : outcome === 'draw'
          ? 'draw'
          : skullReaction
            ? skullReaction
            : botThinking
              ? 'thinking'
              : playing
                ? 'watching'
                : 'idle'
  );
  // The skull's gaze follows the displayed move's destination file, in the
  // board's on-screen orientation — live play and history review alike.
  let skullGaze = $derived.by(() => {
    const ply = reviewPly ?? livePly;
    const move = ply > 0 ? timeline.moves[ply - 1] : null;
    const file = move?.to ? move.to.charCodeAt(0) - 97 : 3.5;
    const onScreen =
      (playing || outcome ? userColor : selectedColor) === 'b'
        ? 7 - file
        : file;
    return (onScreen - 3.5) / 3.5;
  });

  function syncTimeline() {
    timeline = buildTimeline(initialFen, game.history({ verbose: true }));
  }

  /** @param {string} uci */
  function applyUci(uci) {
    const move = game.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4]
    });
    if (!move) return null;
    syncTimeline();
    return move;
  }

  /** @param {{ captured?: string }} move */
  function reactToMove(move) {
    clearTimeout(reactionTimer);
    skullReaction = move.captured
      ? 'capture'
      : game.isCheck()
        ? 'check'
        : 'move';
    const generation = gameGeneration;
    reactionTimer = setTimeout(() => {
      if (generation === gameGeneration) skullReaction = null;
    }, 900);
  }

  function refreshStatus() {
    if (reviewPly != null) {
      statusLine = `Reviewing move ${reviewPly}. Move input is paused.`;
    } else {
      statusLine = `${game.turn() === 'w' ? 'White' : 'Black'} to move${
        game.isCheck() ? ' — check' : ''
      }.`;
    }
    if (!playing) return;
    const terminal = terminalResult(game, userColor);
    if (!terminal) return;
    playing = false;
    outcome = terminal.outcome;
    drawReason = terminal.outcome === 'draw' ? terminal.reason : '';
    status =
      terminal.outcome === 'win'
        ? 'You win. Well played.'
        : terminal.outcome === 'loss'
          ? 'You lose. Better luck next time.'
          : `A draw. ${drawReason}`;
    showOutcomeOverlay = terminal.outcome !== 'win';
    recordEnd(
      {
        game: 'chess_bot',
        result: terminal.outcome,
        moves: game.moveNumber()
      },
      gameGeneration
    );
  }

  /** @param {Record<string, unknown>} payload @param {number} generation */
  function recordEnd(payload, generation) {
    if (scoreRecordedGeneration === generation) return;
    scoreRecordedGeneration = generation;
    void session
      .load()
      .then(() => {
        if (session.status === 'signed_in') {
          void saveScore(payload).catch(() => {});
        }
      })
      .catch(() => {});
  }

  function ensureEngine() {
    fallback ??= new MinimaxWorkerClient({
      createWorker: () => new BotWorker()
    });
    if (!stockfish) {
      try {
        stockfish = new StockfishClient();
      } catch {
        stockfish = undefined;
      }
    }
    engine ??= new BotEngine({ stockfish, fallback });
    return engine;
  }

  /** The on-screen orientation of the board: 'black' when the board is flipped. */
  function boardOrientation() {
    return (playing || outcome ? userColor : selectedColor) === 'b'
      ? 'black'
      : 'white';
  }

  /**
   * The carry plan for a bot move, or null when it cannot be planned. A null plan means the
   * move is shown without hands.
   * @param {any} move
   */
  function safePlan(move) {
    try {
      return planCarry(move, {
        orientation: boardOrientation(),
        small: smallBoard()
      });
    } catch {
      return null;
    }
  }

  /** True when squares are under 40 px, the mobile size that uses a smaller hand. */
  function smallBoard() {
    return (geometry.value?.sq ?? 100) < 40;
  }

  /**
   * Apply one carry hook to the board. Hide and clear remove a piece, place puts one down, and
   * reveal shows the official position.
   * @param {{type: string, square?: string, symbol?: string}} hook
   */
  function applyCarryHook(hook) {
    if (hook.square === undefined) return;
    if (hook.type === 'hide' || hook.type === 'clear') {
      board?.setPiece(hook.square, null, false);
    } else if (hook.type === 'place') {
      board?.setPiece(hook.square, hook.symbol, false);
    } else if (hook.type === 'reveal') {
      board?.setPosition(game.fen(), false);
    }
  }

  /**
   * After a user move, the pupils look at the destination for 1200 ms, then release.
   * A restart cancels the release timer through the game generation.
   * @param {string} square
   */
  function focusUserMove(square) {
    clearTimeout(focusTimer);
    userFocus = lookFromSquare(square, boardOrientation());
    const generation = gameGeneration;
    focusTimer = setTimeout(() => {
      if (generation === gameGeneration) userFocus = null;
    }, 1200);
  }

  /**
   * The shared end of a bot move: last-move marker, skull reaction and status text.
   * @param {{from: string, to: string, captured?: string}} move
   */
  function settleBotMove(move) {
    reactToMove(move);
    showLastMove(board, move.from, move.to);
    refreshStatus();
    if (playing) status = 'Your move.';
  }

  /**
   * Run a snapped move: the captured piece goes, the official position appears at once, and the
   * moving hand (when hands are shown) rests on the destination for 400 ms before the grip.
   * @param {Array<import('../../../lib/break/chess/sentinel/present-mode.js').SnapStep>} steps
   * @param {{from: string, to: string}} move
   */
  function runSnapSteps(steps, move) {
    for (const step of steps) {
      if (step.type === 'clear') {
        board?.setPiece(step.square, null, false);
      } else if (step.type === 'reveal') {
        if (reviewPly == null) board?.setPosition(game.fen(), false);
      } else if (step.type === 'hand_at') {
        clearTimeout(snapTimer);
        snapHand = { hand: step.hand, square: step.square };
      } else if (step.type === 'hand_grip') {
        clearTimeout(snapTimer);
        snapTimer = setTimeout(() => {
          snapHand = null;
        }, 400);
      }
    }
    settleBotMove(move);
  }

  /**
   * Show a bot move that the engine has already applied to `game`. The hands carry the piece
   * when they are available; otherwise the position simply updates.
   * @param {any} move
   */
  function presentBotMove(move) {
    const plan = safePlan(move);
    const presentation = resolvePresentation(
      {
        reviewing: reviewPly != null,
        reducedMotion: motion.reducedMotion,
        reactionAllowed: motion.reactionAllowed,
        handsAvailable: handsAvailable && plan != null,
        spriteReady: board != null,
        boardMeasured: geometry.value != null
      },
      move,
      plan,
      boardOrientation()
    );
    if (presentation.mode === 'snap') {
      runSnapSteps(presentation.steps, move);
      return;
    }
    if (presentation.mode === 'carry') {
      carrying = true;
      status = 'The bot is moving.';
      carry.play(presentation.plan, {
        orientation: boardOrientation,
        small: smallBoard,
        applyHook: applyCarryHook,
        onReveal: () => {
          carrying = false;
          settleBotMove(move);
        },
        onDone: () => {
          carrying = false;
        }
      });
      return;
    }
    if (reviewPly == null) board?.setPosition(game.fen(), true);
    settleBotMove(move);
  }

  function playRandomFallback() {
    const moves = game.moves({ verbose: true });
    const pick = moves[Math.floor(Math.random() * moves.length)];
    if (pick) {
      const applied = game.move(pick);
      syncTimeline();
      fallbackNote =
        'Stockfish is unavailable; a simple local move was played.';
      presentBotMove(applied);
      return;
    }
    fallbackNote = 'Stockfish is unavailable; a simple local move was played.';
    if (reviewPly == null) board?.setPosition(game.fen(), true);
    refreshStatus();
  }

  async function botMove() {
    if (!playing || game.turn() === userColor) return;
    const generation = gameGeneration;
    const requestId = ++requestSeq;
    botThinking = true;
    status = 'The bot is thinking.';
    try {
      const result = await ensureEngine().chooseMove({
        fen: game.fen(),
        difficulty: activeDifficulty,
        seed,
        requestId,
        isLegal: (/** @type {string} */ uci) => isLegalUci(game, uci)
      });
      if (generation !== gameGeneration) return;
      const move = result?.uci ? applyUci(result.uci) : null;
      if (!move) throw new Error('engine returned no legal move');
      botThinking = false;
      if (result.engine === 'minimax') {
        fallbackNote =
          'Stockfish is unavailable; the local fallback is playing.';
      }
      presentBotMove(move);
    } catch {
      if (generation !== gameGeneration) return;
      botThinking = false;
      playRandomFallback();
    }
  }

  function scheduleBotMove() {
    clearTimeout(botTimer);
    const generation = gameGeneration;
    botTimer = setTimeout(() => {
      if (generation === gameGeneration) void botMove();
    }, 50);
  }

  /** @param {'w' | 'b'} color */
  function selectColor(color) {
    selectedColor = color;
    saveBotPreferences(
      { color: selectedColor, difficulty: difficultyId },
      globalThis.localStorage
    );
    if (!playing) setBoardOrientation(board, color);
  }

  function selectDifficulty() {
    saveBotPreferences(
      { color: selectedColor, difficulty: difficultyId },
      globalThis.localStorage
    );
  }

  function startGame() {
    gameGeneration += 1;
    requestSeq += 1;
    clearTimeout(botTimer);
    // A restart drops any carry in progress: no more board calls from the old game.
    carry.cancel();
    clearTimeout(snapTimer);
    clearTimeout(focusTimer);
    userFocus = null;
    snapHand = null;
    carrying = false;
    engine?.stop();
    userColor = selectedColor;
    activeDifficulty = getDifficulty(difficultyId);
    game = new Chess();
    timeline = buildTimeline(initialFen, []);
    reviewPly = null;
    outcome = null;
    drawReason = '';
    showOutcomeOverlay = false;
    fallbackNote = '';
    seed = `${Date.now()}-${gameGeneration}`;
    botThinking = false;
    skullReaction = null;
    clearTimeout(reactionTimer);
    playing = true;
    clearLastMove(board);
    board?.setPosition(game.fen());
    setBoardOrientation(board, userColor);
    status = userColor === 'w' ? 'Your move.' : 'The bot opens.';
    refreshStatus();
    if (game.turn() !== userColor) void botMove();
  }

  /** @param {number} ply */
  function reviewMove(ply) {
    // Land the board on the live position first, then show the history position.
    carry.finishNow();
    reviewPly = Math.max(0, Math.min(ply, livePly));
    board?.setPosition(timelinePosition(timeline, reviewPly));
    status = 'Reviewing history. Return to live to continue.';
    refreshStatus();
  }

  function previousMove() {
    reviewMove(reviewPly == null ? livePly - 1 : reviewPly - 1);
  }

  function nextMove() {
    if (reviewPly == null) return;
    if (reviewPly >= livePly - 1) returnToLive();
    else reviewMove(reviewPly + 1);
  }

  function returnToLive() {
    reviewPly = null;
    board?.setPosition(game.fen(), true);
    if (playing) {
      status =
        game.turn() === userColor ? 'Your move.' : 'The bot is thinking.';
    } else if (outcome === 'win') {
      status = 'You win. Well played.';
    } else if (outcome === 'loss') {
      status = 'You lose. Better luck next time.';
    } else if (outcome === 'draw') {
      status = `A draw. ${drawReason}`;
    }
    refreshStatus();
  }

  function closeOutcome() {
    showOutcomeOverlay = false;
  }

  onDestroy(() => {
    gameGeneration += 1;
    clearTimeout(botTimer);
    clearTimeout(reactionTimer);
    clearTimeout(snapTimer);
    clearTimeout(focusTimer);
    carry.cancel();
    board?.destroy();
    void engine?.dispose();
    fallback?.dispose();
  });

  $effect(() => {
    if (!showOutcomeOverlay || !outcomeEl) return;
    void tick().then(() => outcomeEl?.focus());
  });

  onMount(async () => {
    const saved = loadBotPreferences(globalThis.localStorage);
    selectedColor = saved.color;
    difficultyId = saved.difficulty;
    activeDifficulty = getDifficulty(difficultyId);
    void session.load().catch(() => {});
    if (!boardEl) return;
    const container = boardEl;
    const { board: themed, INPUT_EVENT_TYPE } = await mountThemedBoard(
      container,
      () =>
        reviewPly == null ? game.fen() : timelinePosition(timeline, reviewPly),
      userColor
    );
    if (!themed) return;
    board = themed;
    geometry.remeasure();
    setBoardOrientation(board, playing ? userColor : selectedColor);
    const last = game.history({ verbose: true }).at(-1);
    if (last) showLastMove(board, last.from, last.to);
    board.enableMoveInput((event) => {
      if (event.type !== INPUT_EVENT_TYPE.validateMoveInput) return true;
      if (carrying) return false;
      if (!playing || reviewPly != null || game.turn() !== userColor)
        return false;
      const move = game.move({
        from: event.squareFrom ?? '',
        to: event.squareTo ?? '',
        promotion: 'q'
      });
      if (!move) return false;
      showLastMove(board, move.from, move.to);
      syncTimeline();
      reactToMove(move);
      focusUserMove(move.to);
      board?.setPosition(game.fen(), true);
      refreshStatus();
      if (playing && game.turn() !== userColor) scheduleBotMove();
      return true;
    });
    refreshStatus();
  });
</script>

<Seo
  title="Chess bot · Counterspell"
  description="A focused game of chess against a bounded Stockfish engine in the break room."
  path="/break/bot"
/>

<AppShell>
  <div class="bot-page">
    <header class="bot-header">
      <div>
        <p class="eyebrow">Break room</p>
        <h1>Chess bot</h1>
      </div>
    </header>

    <div class="bot-controls" aria-label="Game setup">
      <div class="segmented" role="group" aria-label="Choose your side">
        <button
          type="button"
          class="segment"
          class:selected={selectedColor === 'w'}
          aria-pressed={selectedColor === 'w'}
          onclick={() => selectColor('w')}
        >
          Play White
        </button>
        <button
          type="button"
          class="segment"
          class:selected={selectedColor === 'b'}
          aria-pressed={selectedColor === 'b'}
          onclick={() => selectColor('b')}
        >
          Play Black
        </button>
      </div>

      <label class="difficulty-label">
        <span>Difficulty</span>
        <select
          value={difficultyId}
          onchange={(event) => {
            difficultyId = event.currentTarget.value;
            selectDifficulty();
          }}
        >
          {#each DIFFICULTY_LEVELS as level (level.id)}
            <option value={level.id}>
              {level.label}
            </option>
          {/each}
        </select>
      </label>

      <button type="button" class="start-button" onclick={startGame}>
        {playing ? 'Restart' : 'Start game'}
      </button>
    </div>

    <div class="bot-layout">
      <section
        class="board-column"
        aria-label="Chess game"
        bind:this={boardColumnEl}
      >
        {#if playing || outcome}
          <div class="skull-wrap" aria-hidden="true">
            <SkullSentinel
              state={skullState}
              gaze={skullGaze}
              look={carry.frame?.look ?? userFocus}
              motion={motion.running ? 'on' : 'off'}
            />
          </div>
        {/if}
        <div class="board-shell" bind:this={boardShellEl}>
          <div
            bind:this={boardEl}
            class="break-board"
            role="img"
            aria-label="Chessboard"
          ></div>
          {#if (playing || outcome) && handsArt && geometry.value}
            <SentinelHands
              geometry={geometry.value}
              art={handsArt}
              frame={carry.frame}
              snap={snapHand}
              orientation={boardOrientation()}
              pose={skullState}
              small={smallBoard()}
              motion={motion.running ? 'on' : 'off'}
            />
          {/if}
        </div>
        <div class="status-strip">
          <output class="status-line" aria-live="polite">{statusLine}</output>
          <p role="status" class="status-message">{status}</p>
          {#if fallbackNote}
            <p role="status" class="fallback-note">{fallbackNote}</p>
          {/if}
        </div>
      </section>

      <aside class="history-column">
        <MoveHistory
          rows={moveRows}
          {reviewPly}
          {livePly}
          onReview={reviewMove}
          onPrevious={previousMove}
          onNext={nextMove}
          onLive={returnToLive}
        />
        <details class="position-details">
          <summary>Position details</summary>
          <code>{displayFen}</code>
        </details>
      </aside>
    </div>

    <div class="bot-footer">
      {#if session.status === 'signed_out'}
        <p>
          <a href={resolve('/login?return_to=/break/bot')}>Sign in</a>
          to save your results.
        </p>
      {/if}
      <a href="https://github.com/nmrugg/stockfish.js/tree/v19.0.1">
        Engine licence and source
      </a>
      <a href={resolve('/break')}>Back to the break room</a>
    </div>
  </div>

  {#if outcome === 'win'}
    <div class="confetti" aria-hidden="true">
      {#each Array.from({ length: 44 }, (_, i) => i) as piece (piece)}
        <i
          style={`--dx:${(Math.cos(piece * 2.4) * (14 + (piece % 5) * 7)).toFixed(1)}vmin; --dy:${(Math.sin(piece * 2.4) * (10 + (piece % 4) * 6)).toFixed(1)}vmin; --delay:${(piece % 7) * 38}ms; --turn:${((piece * 137) % 720) - 360}deg`}
        ></i>
      {/each}
    </div>
  {/if}

  {#if showOutcomeOverlay}
    <div class="result-scrim">
      <div
        bind:this={outcomeEl}
        class="result-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
        tabindex="-1"
        onkeydown={(event) => event.key === 'Escape' && closeOutcome()}
      >
        <div class="result-skull">
          <SkullSentinel
            state={outcome === 'loss' ? 'victorious' : 'draw'}
            large={true}
          />
        </div>
        <h2 id="result-title">
          {outcome === 'loss' ? 'You lose. Better luck next time.' : 'A draw.'}
        </h2>
        {#if outcome === 'draw'}<p>{drawReason}</p>{/if}
        <button type="button" class="dismiss" onclick={closeOutcome}>
          Close result
        </button>
      </div>
    </div>
  {/if}
</AppShell>

<style>
  .bot-page {
    width: min(100%, 1120px);
    margin-inline: auto;
  }

  .bot-header {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 0.875rem;
  }

  .eyebrow {
    margin-bottom: 0.125rem;
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-faint);
  }

  h1 {
    font-size: clamp(1.375rem, 2.4vw, 1.75rem);
    font-weight: 650;
    line-height: 1.1;
  }

  .bot-footer {
    font-size: 0.8125rem;
    color: var(--text-muted);
  }

  .bot-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.875rem;
  }

  .segmented {
    display: inline-flex;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: 0.625rem;
    background: var(--surface);
  }

  .segment {
    min-height: 2.25rem;
    padding: 0.375rem 0.75rem;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }

  .segment + .segment {
    border-left: 1px solid var(--border);
  }

  .segment.selected {
    background: var(--accent-moss-deep);
    color: var(--text);
  }

  .difficulty-label {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.25rem;
    border: 1px solid var(--border);
    border-radius: 0.625rem;
    padding-inline: 0.625rem;
    background: var(--surface);
    font-size: 0.8125rem;
    color: var(--text-muted);
  }

  select {
    min-height: 2rem;
    border: 0;
    background: transparent;
    color: var(--text);
    font: inherit;
  }

  .start-button {
    min-height: 2.25rem;
    border-radius: 0.625rem;
    padding: 0.375rem 0.875rem;
    background: var(--accent-candle);
    color: var(--bg);
    font-size: 0.8125rem;
    font-weight: 650;
  }

  .segment:focus-visible,
  select:focus-visible,
  .start-button:focus-visible,
  .dismiss:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  .bot-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(220px, 300px);
    gap: 1.25rem;
    align-items: start;
  }

  .board-column {
    min-width: 0;
  }

  /* The jaw overlaps the top rail by --skull-overlap, so the hands and the skull read as one. */
  .skull-wrap {
    --skull-overlap: 1.1rem;
    position: relative;
    z-index: 2;
    display: flex;
    justify-content: center;
    height: 9rem;
    margin-bottom: calc(-1 * var(--skull-overlap));
    pointer-events: none;
  }

  .board-shell {
    position: relative;
    min-width: 0;
  }

  .status-strip {
    display: grid;
    gap: 0.125rem;
    margin-top: 0.625rem;
    font-size: 0.8125rem;
  }

  .status-line {
    color: var(--text-muted);
  }

  .status-message {
    color: var(--text);
  }

  .bot-footer {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem 0.75rem;
  }

  .fallback-note,
  .bot-footer a {
    color: var(--text-muted);
  }

  .history-column {
    min-width: 0;
    padding-top: 8.5rem;
  }

  .position-details {
    margin-top: 0.75rem;
    font-size: 0.75rem;
    color: var(--text-faint);
  }

  .position-details summary {
    cursor: pointer;
    color: var(--text-muted);
  }

  .position-details code {
    display: block;
    overflow-wrap: anywhere;
    margin-top: 0.375rem;
    font-family: var(--font-mono);
  }

  .bot-footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.75rem;
    margin-top: 1rem;
  }

  .bot-footer a {
    /* WCAG 2.5.8: targets are at least 24 px tall. */
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    text-decoration: underline;
    text-underline-offset: 0.18em;
  }

  .result-scrim {
    position: fixed;
    inset: 0;
    z-index: 40;
    display: grid;
    place-items: center;
    padding: 1rem;
    background: rgb(4 8 9 / 0.78);
    backdrop-filter: blur(6px);
  }

  .result-dialog {
    display: grid;
    justify-items: center;
    gap: 0.75rem;
    width: min(100%, 28rem);
    border: 1px solid var(--border-strong);
    border-radius: 1rem;
    padding: 1.25rem;
    background:
      radial-gradient(
        circle at 50% 0%,
        rgb(217 162 91 / 0.12),
        transparent 44%
      ),
      var(--surface);
    box-shadow: 0 24px 80px rgb(0 0 0 / 0.55);
    text-align: center;
  }

  .result-dialog h2 {
    font-size: 1.25rem;
    font-weight: 650;
  }

  .result-skull :global(.skull-sentinel) {
    inline-size: 13rem;
    block-size: 13rem;
  }

  .dismiss {
    min-height: 2.25rem;
    border: 1px solid var(--border);
    border-radius: 0.625rem;
    padding: 0.375rem 0.75rem;
    color: var(--text);
  }

  .confetti {
    position: fixed;
    inset: 0;
    z-index: 35;
    overflow: hidden;
    pointer-events: none;
  }

  .confetti i {
    position: absolute;
    top: 50%;
    left: 50%;
    inline-size: 0.45rem;
    block-size: 0.7rem;
    border-radius: 0.1rem;
    background: var(--accent-candle);
    animation: confetti-burst 3.4s cubic-bezier(0.12, 0.8, 0.3, 1) forwards;
    animation-delay: var(--delay);
    transform: rotate(var(--turn));
  }

  .confetti i:nth-child(4n + 1) {
    background: var(--danger);
  }

  .confetti i:nth-child(4n + 2) {
    background: var(--success);
  }

  .confetti i:nth-child(4n + 3) {
    background: var(--text);
  }

  .confetti i:nth-child(6n) {
    border-radius: 50%;
    background: var(--accent-candle-glow);
  }

  /* Halloween burst: shards pop from the centre of the board, fly out on
     their own vectors, then sink and gutter out like embers. */
  @keyframes confetti-burst {
    0% {
      transform: translate(-50%, -50%) scale(0.3) rotate(0deg);
      opacity: 0;
    }
    4% {
      opacity: 1;
    }
    38% {
      transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy)))
        scale(1) rotate(calc(var(--turn) * 0.55));
      opacity: 1;
      animation-timing-function: cubic-bezier(0.55, 0.1, 0.8, 0.4);
    }
    100% {
      transform: translate(
          calc(-50% + var(--dx) * 1.05),
          calc(-50% + var(--dy) + 22vh)
        )
        scale(0.85) rotate(var(--turn));
      opacity: 0;
    }
  }

  @media (max-width: 860px) {
    .bot-header {
      align-items: start;
      flex-direction: column;
      gap: 0.25rem;
    }

    .bot-layout {
      grid-template-columns: minmax(0, 1fr);
    }

    .history-column {
      padding-top: 0;
    }
  }

  @media (max-width: 420px) {
    .bot-controls,
    .segmented,
    .difficulty-label,
    .start-button {
      width: 100%;
    }

    .segment,
    .difficulty-label {
      flex: 1;
    }

    .difficulty-label {
      justify-content: space-between;
    }

    .skull-wrap {
      height: 7rem;
      margin-bottom: 0.25rem;
    }

    .skull-wrap :global(.skull-sentinel) {
      width: 7rem;
      height: 7rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .confetti i {
      animation: none;
      opacity: 0;
    }
  }
</style>
