/* global $effect -- runes are compiled in this file; ESLint does not know them in a plain test module */
import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createBoardGeometry } from './board-geometry.svelte.js';
import { defined } from './test-arbitraries.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * A stub board whose size the test can change. Without an inner border rect, measurement insets width/25.
 * @param {number} width
 */
function stubBoard(width) {
  const board = {
    width,
    getBoundingClientRect() {
      return { left: 0, top: 0, width: board.width, height: board.width };
    }
  };
  return board;
}

/**
 * Mount the geometry in an effect root and flush the effects, the way a component would.
 * The getter returns a stub element, so its type is any.
 * @param {() => any} getBoard
 */
function mount(getBoard) {
  /** @type {ReturnType<typeof createBoardGeometry> | undefined} */
  let geometry;
  const destroy = $effect.root(() => {
    geometry = createBoardGeometry(getBoard, () => null);
  });
  flushSync();
  return { geometry: defined(geometry), destroy };
}

describe('createBoardGeometry', () => {
  it('measures the board after mount', () => {
    const board = stubBoard(400);
    const { geometry, destroy } = mount(() => board);
    // 400 wide, inset 400/25 = 16 on each side: 368 across eight squares.
    expect(defined(geometry.value).sq).toBeCloseTo(46, 6);
    destroy();
  });

  it('updates the value when remeasure runs after a size change', () => {
    const board = stubBoard(400);
    const { geometry, destroy } = mount(() => board);
    board.width = 800;
    geometry.remeasure();
    // 800 wide, inset 32: 736 across eight squares.
    expect(defined(geometry.value).sq).toBeCloseTo(92, 6);
    destroy();
  });

  it('measures on window resize when there is no ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const board = stubBoard(400);
    const { geometry, destroy } = mount(() => board);
    board.width = 800;
    window.dispatchEvent(new Event('resize'));
    expect(defined(geometry.value).sq).toBeCloseTo(92, 6);
    destroy();
  });

  it('is null for an unmounted board', () => {
    const { geometry, destroy } = mount(() => null);
    expect(geometry.value).toBeNull();
    destroy();
  });

  it('is null for a board with no width', () => {
    const { geometry, destroy } = mount(() => stubBoard(0));
    expect(geometry.value).toBeNull();
    destroy();
  });

  it('disconnects its ResizeObserver when the effect is destroyed', () => {
    const disconnect = vi.fn();
    class RecordingObserver {
      observe() {}
      disconnect() {
        disconnect();
      }
    }
    vi.stubGlobal('ResizeObserver', RecordingObserver);
    const { destroy } = mount(() => stubBoard(400));
    expect(disconnect).not.toHaveBeenCalled();
    destroy();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
