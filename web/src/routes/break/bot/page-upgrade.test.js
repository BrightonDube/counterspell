import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ saveScore: vi.fn() }));
const stockfishMock = vi.hoisted(() => {
  /** @type {unknown[]} */
  const instances = [];
  return { instances, chooseMove: vi.fn() };
});
const fallbackMock = vi.hoisted(() => {
  /** @type {Array<{
    onmessage: ((event: { data: unknown }) => void) | null,
    postMessage: (message: unknown) => void,
    lastMessage?: { requestId?: number },
    terminate: () => void
  }>} */
  const instances = [];
  return { instances };
});
const boardMock = vi.hoisted(() => ({
  /** @type {((event: { type: string, squareFrom?: string, squareTo?: string }) => boolean) | undefined} */
  inputHandler: undefined,
  /** @type {string[]} */
  positions: []
}));

vi.mock('#lib/break/api.js', () => api);
vi.mock('$app/paths', () => ({
  resolve: (/** @type {string} */ path) => path
}));
vi.mock('$app/state', () => ({
  page: { url: new URL('https://counterspel.online/break/bot') }
}));
vi.mock('#lib/break/stockfish-client.js', () => ({
  StockfishClient: function StockfishClient() {
    const instance = {
      chooseMove: stockfishMock.chooseMove,
      stop: vi.fn(),
      dispose: vi.fn()
    };
    stockfishMock.instances.push(instance);
    return instance;
  }
}));
vi.mock('#lib/break/bot.worker.js?worker', () => ({
  default: function BotWorker() {
    const worker = {
      onmessage: null,
      postMessage: vi.fn((/** @type {unknown} */ message) => {
        worker.lastMessage = /** @type {{ requestId?: number }} */ (message);
      }),
      lastMessage: /** @type {{ requestId?: number } | undefined} */ (
        undefined
      ),
      terminate: vi.fn()
    };
    fallbackMock.instances.push(worker);
    return worker;
  }
}));
vi.mock('cm-chessboard/assets/chessboard.css', () => ({}));
vi.mock('cm-chessboard/src/extensions/markers/Markers.js', () => ({
  Markers: function Markers() {},
  MARKER_TYPE: {
    frame: { class: 'marker-frame', slice: 'markerFrame' },
    framePrimary: { class: 'marker-frame-primary', slice: 'markerFrame' }
  }
}));
vi.mock('cm-chessboard', () => ({
  Chessboard: class {
    /** @param {string} position */
    setPosition(position) {
      boardMock.positions.push(position);
    }
    setOrientation() {}
    /** @param {(event: { type: string, squareFrom?: string, squareTo?: string }) => boolean} handler */
    enableMoveInput(handler) {
      boardMock.inputHandler = handler;
    }
    addMarker() {}
    removeMarkers() {}
    destroy() {}
  },
  INPUT_EVENT_TYPE: { validateMoveInput: 'validateMoveInput' }
}));

import { session } from '#lib/auth/session.svelte.js';
import BotPage from './+page.svelte';

beforeEach(() => {
  session.status = 'signed_in';
  session.user = { id: 'u1' };
  stockfishMock.chooseMove.mockResolvedValue({ uci: 'e7e5' });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
  boardMock.inputHandler = undefined;
  boardMock.positions.length = 0;
  stockfishMock.instances.length = 0;
  fallbackMock.instances.length = 0;
  session.user = null;
  session.status = 'unknown';
});

async function renderAndStart(color = 'Play White') {
  render(BotPage);
  await screen.findByRole('img', { name: 'Chessboard' });
  await fireEvent.click(screen.getByRole('button', { name: color }));
  await fireEvent.click(screen.getByRole('button', { name: /start game/i }));
  await waitFor(() => expect(boardMock.inputHandler).toBeTypeOf('function'));
}

describe('chess bot controls', () => {
  it('shows six bounded Stockfish levels and compact side selection', async () => {
    render(BotPage);
    await screen.findByRole('img', { name: 'Chessboard' });
    const select = screen.getByRole('combobox', { name: 'Difficulty' });
    expect(
      within(select)
        .getAllByRole('option')
        .map((o) => o.textContent)
    ).toEqual([
      'Beginner',
      'Easy',
      'Intermediate',
      'Advanced',
      'Expert',
      'Master'
    ]);
    expect(screen.getByRole('button', { name: 'Play White' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Play Black' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start game' })).toBeTruthy();
  });

  it('persists a valid color and difficulty choice', async () => {
    render(BotPage);
    await screen.findByRole('img', { name: 'Chessboard' });
    await fireEvent.click(screen.getByRole('button', { name: 'Play Black' }));
    await fireEvent.change(
      screen.getByRole('combobox', { name: 'Difficulty' }),
      {
        target: { value: 'master' }
      }
    );
    expect(localStorage.getItem('counterspell.break-bot.preferences.v1')).toBe(
      '{"color":"b","difficulty":"master"}'
    );
  });

  it('lazy-loads Stockfish only when a bot move is needed', async () => {
    await renderAndStart('Play White');
    expect(stockfishMock.instances).toHaveLength(0);
    const accepted = boardMock.inputHandler?.({
      type: 'validateMoveInput',
      squareFrom: 'e2',
      squareTo: 'e4'
    });
    expect(accepted).toBe(true);
    await waitFor(() => expect(stockfishMock.instances).toHaveLength(1));
    await waitFor(() =>
      expect(stockfishMock.chooseMove).toHaveBeenCalledWith(
        expect.objectContaining({
          fen: expect.stringContaining(' b '),
          difficulty: expect.objectContaining({ id: 'intermediate' })
        })
      )
    );
    await waitFor(() => expect(screen.getByText('Your move.')).toBeTruthy());
  });
});

describe('engine fallback and stale responses', () => {
  it('uses the minimax worker when Stockfish returns an illegal move', async () => {
    stockfishMock.chooseMove.mockResolvedValue({ uci: 'a1a8' });
    await renderAndStart('Play White');
    boardMock.inputHandler?.({
      type: 'validateMoveInput',
      squareFrom: 'e2',
      squareTo: 'e4'
    });
    await waitFor(() =>
      expect(fallbackMock.instances[0]?.postMessage).toHaveBeenCalled()
    );
    const request = fallbackMock.instances[0].lastMessage;
    fallbackMock.instances[0].onmessage?.({
      data: { ok: true, requestId: request?.requestId, uci: 'e7e5' }
    });
    const history = await screen.findByRole('region', { name: 'Move history' });
    await waitFor(() => expect(history.textContent).toContain('e5'));
    expect(screen.getByText(/local fallback/i)).toBeTruthy();
  });

  it('discards a Stockfish reply after the game is restarted', async () => {
    /** @type {(value: {uci: string}) => void} */
    let finishFirst = () => {};
    stockfishMock.chooseMove
      .mockImplementationOnce(
        () => new Promise((resolve) => (finishFirst = resolve))
      )
      .mockImplementation(() => new Promise(() => {}));
    render(BotPage);
    await screen.findByRole('img', { name: 'Chessboard' });
    await fireEvent.click(screen.getByRole('button', { name: 'Play Black' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    await waitFor(() => expect(stockfishMock.chooseMove).toHaveBeenCalled());
    await fireEvent.click(screen.getByRole('button', { name: /restart/i }));
    finishFirst({ uci: 'e2e4' });
    await waitFor(() =>
      expect(stockfishMock.chooseMove).toHaveBeenCalledTimes(2)
    );
    const history = screen.getByRole('region', { name: 'Move history' });
    expect(history.textContent).not.toContain('e4');
  });
});

describe('game outcomes', () => {
  it('celebrates a player victory once and records one score', async () => {
    stockfishMock.chooseMove
      .mockResolvedValueOnce({ uci: 'f2f3' })
      .mockResolvedValueOnce({ uci: 'g2g4' });
    await renderAndStart('Play Black');
    const history = screen.getByRole('region', { name: 'Move history' });
    await waitFor(() => expect(history.textContent).toContain('f3'));
    boardMock.inputHandler?.({
      type: 'validateMoveInput',
      squareFrom: 'e7',
      squareTo: 'e5'
    });
    await waitFor(() => expect(history.textContent).toContain('g4'));
    boardMock.inputHandler?.({
      type: 'validateMoveInput',
      squareFrom: 'd8',
      squareTo: 'h4'
    });

    await screen.findByText('You win. Well played.');
    expect(document.querySelectorAll('.confetti i').length).toBeGreaterThan(10);
    expect(
      document
        .querySelector('.board-column .skull-sentinel')
        ?.getAttribute('data-state')
    ).toBe('defeated');
    await waitFor(() =>
      expect(api.saveScore).toHaveBeenCalledWith(
        expect.objectContaining({ game: 'chess_bot', result: 'win' })
      )
    );
    expect(api.saveScore).toHaveBeenCalledTimes(1);
  });

  it('shows an accessible dismissible defeat overlay with the exact message', async () => {
    stockfishMock.chooseMove
      .mockResolvedValueOnce({ uci: 'e7e5' })
      .mockResolvedValueOnce({ uci: 'd8h4' });
    await renderAndStart('Play White');
    boardMock.inputHandler?.({
      type: 'validateMoveInput',
      squareFrom: 'f2',
      squareTo: 'f3'
    });
    const history = screen.getByRole('region', { name: 'Move history' });
    await waitFor(() => expect(history.textContent).toContain('e5'));
    boardMock.inputHandler?.({
      type: 'validateMoveInput',
      squareFrom: 'g2',
      squareTo: 'g4'
    });

    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain('You lose. Better luck next time.');
    await waitFor(() => expect(document.activeElement).toBe(dialog));
    await fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() =>
      expect(api.saveScore).toHaveBeenCalledWith(
        expect.objectContaining({ game: 'chess_bot', result: 'loss' })
      )
    );
    expect(api.saveScore).toHaveBeenCalledTimes(1);

    await fireEvent.click(
      within(history).getByRole('button', {
        name: 'Review move 2 by Black: e5'
      })
    );
    await fireEvent.click(
      screen.getByRole('button', { name: 'Return to live' })
    );
    expect(document.querySelector('.status-message')?.textContent).toBe(
      'You lose. Better luck next time.'
    );
  });
});

describe('move history review', () => {
  it('shows SAN rows and lets a player review then return to live play', async () => {
    await renderAndStart('Play White');
    boardMock.inputHandler?.({
      type: 'validateMoveInput',
      squareFrom: 'e2',
      squareTo: 'e4'
    });
    const history = await screen.findByRole('region', { name: 'Move history' });
    await waitFor(() => {
      expect(history.textContent).toContain('1');
      expect(history.textContent).toContain('e4');
      expect(history.textContent).toContain('e5');
    });
    const next = screen.getByRole('button', { name: 'Next' });
    await fireEvent.click(next);
    expect(next.getAttribute('disabled')).not.toBeNull();
    expect(screen.queryByText(/Reviewing move/)).toBeNull();
    await fireEvent.click(
      within(history).getByRole('button', {
        name: 'Review move 1 by White: e4'
      })
    );
    expect(boardMock.positions.at(-1)).toContain(' b ');
    expect(
      boardMock.inputHandler?.({
        type: 'validateMoveInput',
        squareFrom: 'd2',
        squareTo: 'd4'
      })
    ).toBe(false);
    await fireEvent.click(
      screen.getByRole('button', { name: 'Return to live' })
    );
    expect(
      boardMock.inputHandler?.({
        type: 'validateMoveInput',
        squareFrom: 'd2',
        squareTo: 'd4'
      })
    ).not.toBe(false);
  });
});
