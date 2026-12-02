import { Chess } from 'chess.js';
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PREVIEW_MOVES } from './preview-data.js';
import { load } from './+page.js';
import Preview from './+page.svelte';

vi.mock('cm-chessboard', () => ({
  Chessboard: class {
    setPiece() {}
    setPosition() {}
    enableMoveInput() {}
    addMarker() {}
    removeMarkers() {}
    destroy() {}
  },
  INPUT_EVENT_TYPE: { validateMoveInput: 'validateMoveInput' }
}));
vi.mock('cm-chessboard/assets/chessboard.css', () => ({}));
vi.mock('cm-chessboard/src/extensions/markers/Markers.js', () => ({
  Markers: function Markers() {},
  MARKER_TYPE: { frame: { class: 'marker-frame', slice: 'markerFrame' } }
}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('hands preview route guard', () => {
  it('answers 404 outside development', () => {
    vi.stubEnv('DEV', false);
    let caught = null;
    try {
      load();
    } catch (error) {
      caught = error;
    }
    expect(caught).not.toBeNull();
    expect(caught).toHaveProperty('status', 404);
  });

  it('loads normally in development', () => {
    vi.stubEnv('DEV', true);
    expect(load()).toEqual({});
  });
});

describe('hands preview page', () => {
  it('is titled as a development-only preview', () => {
    render(Preview);
    expect(
      screen.getByRole('heading', {
        name: 'Hand motion preview (development only)'
      })
    ).toBeTruthy();
  });

  it('plays one legal move from its fixed position', () => {
    const { fen, uci } = PREVIEW_MOVES[0];
    const game = new Chess(fen);
    const played = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
    expect(played).not.toBeNull();
    expect(played.san).toBe('d5');
  });
});
