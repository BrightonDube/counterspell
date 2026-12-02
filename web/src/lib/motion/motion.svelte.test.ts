// Tests for the motion controller (dashboard-grimoire-v3 T16, requirements 7.4, 7.5, 7.6, 23.2). `matchMedia`,
// `document.hidden` and `IntersectionObserver` are fakes, so no test touches the browser. Each test names the
// break it catches.
import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMotion } from './motion.svelte';

type Listener = () => void;

/** A fake `matchMedia` result that lets a test flip the reduced-motion flag and fire `change`. */
function fakeMediaQuery(initial: boolean) {
  const listeners = new Set<Listener>();
  const query = {
    matches: initial,
    addEventListener: (_type: string, listener: Listener) => {
      listeners.add(listener);
    },
    removeEventListener: (_type: string, listener: Listener) => {
      listeners.delete(listener);
    }
  };
  return {
    query,
    set(matches: boolean) {
      query.matches = matches;
      for (const listener of listeners) listener();
    },
    listenerCount: () => listeners.size
  };
}

let observers: FakeObserver[] = [];

/** A fake `IntersectionObserver`. A test calls `report` to move the element in or out of the viewport. */
class FakeObserver {
  disconnected = false;
  observed: Element[] = [];
  constructor(
    private readonly callback: (entries: { isIntersecting: boolean }[]) => void
  ) {
    observers.push(this);
  }
  observe(element: Element) {
    this.observed.push(element);
  }
  disconnect() {
    this.disconnected = true;
  }
  report(isIntersecting: boolean) {
    this.callback([{ isIntersecting }]);
  }
}

function setHidden(hidden: boolean): void {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => hidden
  });
  document.dispatchEvent(new Event('visibilitychange'));
}

afterEach(() => {
  vi.unstubAllGlobals();
  observers = [];
  setHidden(false);
});

/** Starts a motion controller inside an effect root, flushes its effects, and returns it with the teardown. */
function start(media: ReturnType<typeof fakeMediaQuery>, element: HTMLElement) {
  vi.stubGlobal('matchMedia', () => media.query);
  vi.stubGlobal('IntersectionObserver', FakeObserver);
  let motion!: ReturnType<typeof createMotion>;
  const teardown = $effect.root(() => {
    motion = createMotion(() => element);
  });
  flushSync();
  return { motion, teardown };
}

describe('createMotion', () => {
  // Breaks if loops run for a learner who asked for reduced motion (requirement 7.4).
  it('runs when motion is allowed, and stops when the learner turns reduced motion on', () => {
    const media = fakeMediaQuery(false);
    const { motion, teardown } = start(media, document.createElement('div'));
    expect(motion.running).toBe(true);

    media.set(true);
    flushSync();
    expect(motion.reducedMotion).toBe(true);
    expect(motion.running).toBe(false);

    media.set(false);
    flushSync();
    expect(motion.running).toBe(true);
    teardown();
  });

  // Breaks if loops keep running while the tab is in the background, and never resume when it returns (requirement 7.5).
  it('stops while the document is hidden and resumes when it becomes visible', () => {
    const media = fakeMediaQuery(false);
    const { motion, teardown } = start(media, document.createElement('div'));

    setHidden(true);
    flushSync();
    expect(motion.running).toBe(false);

    setHidden(false);
    flushSync();
    expect(motion.running).toBe(true);
    teardown();
  });

  // Breaks if art that leaves the viewport keeps animating, and if it stays frozen after re-entry (requirement 7.6).
  it('stops when the element leaves the viewport and resumes when it re-enters', () => {
    const media = fakeMediaQuery(false);
    const { motion, teardown } = start(media, document.createElement('div'));
    const observer = observers[0];
    if (!observer) throw new Error('no observer was created');

    observer.report(false);
    flushSync();
    expect(motion.running).toBe(false);

    observer.report(true);
    flushSync();
    expect(motion.running).toBe(true);
    teardown();
  });

  // Breaks if a browser without IntersectionObserver gets frozen art, so the page would stop animating for no reason.
  it('treats the element as on screen when IntersectionObserver is not available', () => {
    const media = fakeMediaQuery(false);
    vi.stubGlobal('matchMedia', () => media.query);
    vi.stubGlobal('IntersectionObserver', undefined);
    let motion!: ReturnType<typeof createMotion>;
    const teardown = $effect.root(() => {
      motion = createMotion(() => document.createElement('div'));
    });
    flushSync();

    expect(motion.running).toBe(true);
    teardown();
  });

  // Breaks if listeners or the observer survive teardown, leaking work into pages the learner has left.
  it('removes every listener and disconnects the observer when the owner is destroyed', () => {
    const media = fakeMediaQuery(false);
    const { teardown } = start(media, document.createElement('div'));
    const observer = observers[0];
    expect(media.listenerCount()).toBe(1);

    teardown();

    expect(media.listenerCount()).toBe(0);
    expect(observer?.disconnected).toBe(true);
  });
});
