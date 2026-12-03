// Keeps the measured playable rect of a mounted board up to date. Runes module: `value` is
// reactive. It measures after mount, when the board resizes (one ResizeObserver, or the window
// resize event when there is no ResizeObserver), after an SVG redraw, on orientation change, and on demand.

import { measurePlayable } from './geometry.js';

/**
 * @param {() => (Element | null | undefined)} getBoardEl
 * @param {() => (Element | null | undefined)} getContainer
 */
export function createBoardGeometry(getBoardEl, getContainer) {
  /** @type {ReturnType<typeof measurePlayable>} The measured geometry, or null when the board is not mounted or has no width. */
  let value = $state.raw(null);

  /** Measure again and publish the result. */
  function measure() {
    const measured = measurePlayable(
      getBoardEl() ?? null,
      getContainer() ?? null
    );
    value = measured && measured.rect.width > 0 ? measured : null;
  }

  $effect(() => {
    measure();
    const board = getBoardEl();
    const hasObserver = typeof ResizeObserver === 'function';
    /** @type {ResizeObserver | null} */
    let observer = null;
    if (hasObserver && board) {
      observer = new ResizeObserver(measure);
      observer.observe(board);
    }
    // The library defers resize and replaces the playable rect in its SVG.
    // Measure that redraw too, even when the host already reported its new size.
    const redraw =
      board instanceof Element
        ? new MutationObserver((changes) => {
            if (
              changes.some(
                ({ target }) =>
                  target === board ||
                  (target instanceof SVGElement &&
                    target.classList.contains('board'))
              )
            ) {
              measure();
            }
          })
        : null;
    if (redraw && board)
      redraw.observe(board, { childList: true, subtree: true });
    if (!hasObserver) window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);

    return () => {
      observer?.disconnect();
      redraw?.disconnect();
      if (!hasObserver) window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  });

  return {
    get value() {
      return value;
    },
    /** Measure now, for example after the board flips orientation. */
    remeasure: measure
  };
}
