// The bot's hand carries its piece on the board. These tests drive the route with a fake
// frame clock, a board that records every piece and position call, and a bot that plays e2e4.
import { Chess } from 'chess.js';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { planCarry } from '#lib/break/chess/sentinel/carry-plan.js';
import { defined } from '#lib/break/chess/sentinel/test-arbitraries.js';

const api = vi.hoisted(() => ({ saveScore: vi.fn() }));

vi.mock('#lib/break/api.js', () => api);
vi.mock('$app/paths', () => ({
  resolve: (/** @type {string} */ path) => path
}));
vi.mock('$app/state', () => ({
  page: { url: new URL('https://counterspel.online/break/bot') }
}));

const boardMock = vi.hoisted(() => ({
  /** @type {Array<[string, any, boolean]>} */
  pieceCalls: [],
  /** @type {Array<[string, boolean]>} */
  positionCalls: [],
  /** @type {Array<[any, string]>} */
  added: [],
  /** @type {((event: any) => boolean) | undefined} */
  inputHandler: undefined,
  /** Boards constructed so far. The page mounts its board after an async import. */
  constructed: 0
}));

vi.mock('cm-chessboard', () => ({
  Chessboard: class {
    /** @param {HTMLElement} _el */
    constructor(_el) {
      boardMock.constructed += 1;
    }
    /** @param {string} square @param {any} piece @param {boolean} animated */
    setPiece(square, piece, animated) {
      boardMock.pieceCalls.push([square, piece, animated]);
    }
    /** @param {string} fen @param {boolean} animated */
    setPosition(fen, animated) {
      boardMock.positionCalls.push([fen, animated]);
    }
    /** @param {(event: any) => boolean} handler */
    enableMoveInput(handler) {
      boardMock.inputHandler = handler;
    }
    /** @param {any} type @param {string} square */
    addMarker(type, square) {
      boardMock.added.push([type, square]);
    }
    removeMarkers() {}
    destroy() {}
  },
  INPUT_EVENT_TYPE: { validateMoveInput: 'validateMoveInput' }
}));
vi.mock('cm-chessboard/assets/chessboard.css', () => ({}));
vi.mock('cm-chessboard/src/extensions/markers/Markers.js', () => ({
  Markers: function Markers() {},
  MARKER_TYPE: {
    frame: { class: 'marker-frame', slice: 'markerFrame' },
    framePrimary: { class: 'marker-frame-primary', slice: 'markerFrame' }
  }
}));

const stockfishMock = vi.hoisted(() => ({ chooseMove: vi.fn() }));
vi.mock('#lib/break/stockfish-client.js', () => ({
  StockfishClient: class {
    constructor() {
      this.chooseMove = stockfishMock.chooseMove;
    }
    stop() {}
    dispose() {}
  }
}));
vi.mock('#lib/break/bot.worker.js?worker', () => ({
  default: class {
    postMessage() {}
    terminate() {}
  }
}));

import { session } from '#lib/auth/session.svelte.js';
import BotPage from './+page.svelte';

/** Fake frame clock: `advanceTo(t)` sets the time and runs the one pending frame. */
let nowMs = 0;
/** @type {(() => void) | null} */
let pendingFrame = null;

/** Run frames up to time t, in steps, so the carry reaches every hook on the way. */
/** @param {number} t */
function advanceTo(t) {
  for (let step = nowMs; step <= t; step += 50) {
    nowMs = step;
    const cb = pendingFrame;
    pendingFrame = null;
    cb?.();
  }
  nowMs = t;
  const cb = pendingFrame;
  pendingFrame = null;
  cb?.();
}

/** The carry plan for e2e4, with the board flipped for a Black player (the bot opens as White). */
function e2e4Plan() {
  const move = new Chess().move({ from: 'e2', to: 'e4' });
  return planCarry(move, { orientation: 'black', small: false });
}

/** Start a game as Black. The bot opens with e2e4, so its carry runs straight away. */
async function startBotOpening() {
  stockfishMock.chooseMove.mockResolvedValue({
    uci: 'e2e4',
    engine: 'stockfish'
  });
  const view = render(BotPage);
  await screen.findByRole('heading', { name: 'Chess bot' });
  // The board mounts after an async import. A user cannot start a game before it is there, so the
  // test waits for it too; otherwise the bot's first move races the mount and falls back to a snap.
  await waitFor(() => expect(boardMock.constructed).toBeGreaterThan(0));
  await fireEvent.click(screen.getByRole('button', { name: 'Play Black' }));
  boardMock.pieceCalls.length = 0;
  boardMock.positionCalls.length = 0;
  await fireEvent.click(
    screen.getByRole('button', { name: /start game|restart/i })
  );
  // The carry is scheduled but its hooks run only on the fake frame clock, so wait for the frame.
  await waitFor(() => expect(pendingFrame).not.toBeNull());
  // The start itself sets the board position. Only the carry's own calls count from here on.
  boardMock.positionCalls.length = 0;
  return view;
}

beforeEach(() => {
  // The bot page saves the chosen colour. Without a reset, an earlier test's "Play Black" would make
  // the bot move first in this test.
  globalThis.localStorage.clear();
  nowMs = 0;
  pendingFrame = null;
  vi.spyOn(performance, 'now').mockImplementation(() => nowMs);
  vi.stubGlobal('requestAnimationFrame', (/** @type {() => void} */ cb) => {
    pendingFrame = cb;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    pendingFrame = null;
  });
  // Jsdom has no layout. A 400 px board gives 46 px squares, so the hands are not in small mode.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 400,
    height: 400,
    right: 400,
    bottom: 400,
    x: 0,
    y: 0,
    toJSON() {}
  });
  api.saveScore.mockResolvedValue({ ok: true });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  boardMock.pieceCalls.length = 0;
  boardMock.positionCalls.length = 0;
  boardMock.added.length = 0;
  boardMock.inputHandler = undefined;
  boardMock.constructed = 0;
  session.user = null;
  session.capabilities = null;
  session.status = 'unknown';
});

describe('bot carry wiring', () => {
  it('leaves the board untouched until the reveal, then sets the official position once', async () => {
    await startBotOpening();
    const plan = e2e4Plan();
    const reveal = defined(plan.hooks.find((hook) => hook.type === 'reveal'));

    advanceTo(reveal.at - 100);
    expect(boardMock.positionCalls).toHaveLength(0);

    advanceTo(reveal.at + 1);
    expect(boardMock.positionCalls).toHaveLength(1);
    expect(boardMock.positionCalls[0][1]).toBe(false);
  });

  it('hides the moving piece from its origin square when the hand lifts', async () => {
    await startBotOpening();
    advanceTo(planHideTime());
    expect(boardMock.pieceCalls).toContainEqual(['e2', null, false]);
  });

  it('shows the last-move frame after the reveal, not before', async () => {
    await startBotOpening();
    const reveal = defined(
      e2e4Plan().hooks.find((hook) => hook.type === 'reveal')
    );
    advanceTo(reveal.at - 100);
    expect(boardMock.added).toHaveLength(0);
    advanceTo(reveal.at + 1);
    expect(boardMock.added.map(([, square]) => square)).toEqual(
      expect.arrayContaining(['e2', 'e4'])
    );
  });
});

describe('bot carry lifecycle', () => {
  it('stops the carry when the page unmounts mid-carry', async () => {
    const view = await startBotOpening();
    advanceTo(planHideTime());
    view.unmount();
    const callsAtUnmount =
      boardMock.pieceCalls.length + boardMock.positionCalls.length;
    expect(() => advanceTo(3000)).not.toThrow();
    expect(boardMock.pieceCalls.length + boardMock.positionCalls.length).toBe(
      callsAtUnmount
    );
  });

  it('lands on the live position before a history review is shown', async () => {
    await startBotOpening();
    advanceTo(planHideTime());
    const liveGame = new Chess();
    liveGame.move({ from: 'e2', to: 'e4' });
    await fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    const fens = boardMock.positionCalls.map(([fen]) => fen);
    const liveIndex = fens.indexOf(liveGame.fen());
    expect(liveIndex).toBeGreaterThanOrEqual(0);
    // The review position (the start of the game) is set after the live one.
    expect(fens.at(-1)).toBe(new Chess().fen());
    expect(liveIndex).toBeLessThan(fens.length - 1);
  });
});

describe('bot carry input and status', () => {
  it('refuses user moves and says the bot is moving while the hand carries', async () => {
    await startBotOpening();
    advanceTo(planHideTime());
    expect(screen.getByText('The bot is moving.')).toBeTruthy();
    const accepted = defined(boardMock.inputHandler)({
      type: 'validateMoveInput',
      squareFrom: 'e7',
      squareTo: 'e5'
    });
    expect(accepted).toBe(false);
  });

  it('says it is the user move again once the piece is revealed', async () => {
    await startBotOpening();
    const reveal = defined(
      e2e4Plan().hooks.find((hook) => hook.type === 'reveal')
    );
    advanceTo(reveal.at + 1);
    await tick();
    expect(screen.getByText('Your move.')).toBeTruthy();
  });
});

describe('bot snap under reduced motion', () => {
  it('sets the official position at once, with no carry frames', async () => {
    vi.stubGlobal('matchMedia', (/** @type {string} */ query) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener() {},
      removeEventListener() {}
    }));
    stockfishMock.chooseMove.mockResolvedValue({
      uci: 'e2e4',
      engine: 'stockfish'
    });
    render(BotPage);
    await screen.findByRole('heading', { name: 'Chess bot' });
    await waitFor(() => expect(boardMock.constructed).toBeGreaterThan(0));
    await fireEvent.click(screen.getByRole('button', { name: 'Play Black' }));
    boardMock.pieceCalls.length = 0;
    boardMock.positionCalls.length = 0;
    await fireEvent.click(
      screen.getByRole('button', { name: /start game|restart/i })
    );
    await waitFor(() =>
      expect(boardMock.positionCalls.length).toBeGreaterThan(0)
    );
    // The official position lands at once, not animated, with e2 empty and e4 filled.
    expect(defined(boardMock.positionCalls.at(-1))[1]).toBe(false);
    const afterE4 = new Chess();
    afterE4.move({ from: 'e2', to: 'e4' });
    expect(defined(boardMock.positionCalls.at(-1))[0]).toBe(afterE4.fen());
  });
});

describe('bot carry motion gate and user focus', () => {
  it('finishes the carry at once when the tab is hidden', async () => {
    await startBotOpening();
    advanceTo(planHideTime());
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true
    });
    document.dispatchEvent(new Event('visibilitychange'));
    try {
      await waitFor(() => {
        const liveGame = new Chess();
        liveGame.move({ from: 'e2', to: 'e4' });
        expect(boardMock.positionCalls.at(-1)?.[0]).toBe(liveGame.fen());
      });
    } finally {
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        value: false
      });
    }
  });

  it('turns the pupils toward the destination after a user move', async () => {
    stockfishMock.chooseMove.mockResolvedValue({
      uci: 'e7e5',
      engine: 'stockfish'
    });
    render(BotPage);
    await screen.findByRole('heading', { name: 'Chess bot' });
    await fireEvent.click(
      screen.getByRole('button', { name: /start game|restart/i })
    );
    await waitFor(() => expect(boardMock.inputHandler).toBeDefined());
    const pupilX = () =>
      Number(document.querySelector('circle.pupil-right')?.getAttribute('cx'));
    const before = pupilX();
    defined(boardMock.inputHandler)({
      type: 'validateMoveInput',
      squareFrom: 'e2',
      squareTo: 'e4'
    });
    await tick();
    expect(pupilX()).toBeGreaterThan(before);
  });
});

/** The time at which the origin square is cleared, from the same plan the route uses. */
function planHideTime() {
  return defined(e2e4Plan().hooks.find((hook) => hook.type === 'hide')).at + 1;
}
