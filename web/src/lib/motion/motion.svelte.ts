// Runes controller for decorative motion (dashboard-grimoire-v3 T16). It feeds the browser's reduced-motion
// setting, tab visibility and viewport position into the pure gate in `motion-core.ts`. Every listener and
// observer it adds is removed when the owning effect is destroyed.
import {
  loopsRunning,
  reactionAllowed,
  type MotionInputs
} from './motion-core';

/** The live motion state a decorative component reads. */
export interface Motion {
  /** True when this element's loops should run right now. */
  readonly running: boolean;
  /** True when the visitor has asked for reduced motion. */
  readonly reducedMotion: boolean;
  /** True when a one-off reaction (for example the Familiar's verdict reaction) may play. */
  readonly reactionAllowed: boolean;
}

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Creates the motion state for one element. `element` returns the element to watch for viewport position, or
 * `undefined` before it is mounted. Call this inside a component's setup or an effect root.
 */
export function createMotion(element: () => HTMLElement | undefined): Motion {
  let reducedMotion = $state(false);
  let documentHidden = $state(false);
  // Without IntersectionObserver the element counts as on screen, so the page still animates.
  let onScreen = $state(true);

  const inputs = $derived<MotionInputs>({
    reducedMotion,
    documentHidden,
    onScreen
  });

  $effect(() => {
    const target = element();
    const cleanups: (() => void)[] = [];

    if (typeof globalThis.matchMedia === 'function') {
      const query = globalThis.matchMedia(REDUCED_QUERY);
      const onQueryChange = () => {
        reducedMotion = query.matches;
      };
      onQueryChange();
      query.addEventListener('change', onQueryChange);
      cleanups.push(() => query.removeEventListener('change', onQueryChange));
    }

    const onVisibility = () => {
      documentHidden = document.hidden;
    };
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    cleanups.push(() =>
      document.removeEventListener('visibilitychange', onVisibility)
    );

    if (target && typeof globalThis.IntersectionObserver === 'function') {
      const observer = new globalThis.IntersectionObserver(
        (entries) => {
          const latest = entries[entries.length - 1];
          if (latest) onScreen = latest.isIntersecting;
        },
        { threshold: 0 }
      );
      observer.observe(target);
      cleanups.push(() => observer.disconnect());
    }

    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  });

  return {
    get running() {
      return loopsRunning(inputs);
    },
    get reducedMotion() {
      return reducedMotion;
    },
    get reactionAllowed() {
      return reactionAllowed(inputs);
    }
  };
}
