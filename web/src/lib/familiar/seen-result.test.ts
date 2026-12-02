// dashboard-grimoire-v3 T26: the Familiar reaction decision and its marker store (Requirements 9.4, 9.5, 9.6,
// 9.7). Each test names the break it catches. Storage is a fake, so no test touches a real browser.
import { describe, expect, it } from 'vitest';
import {
  decideReaction,
  localStorageMarkerStore,
  markerKey
} from './seen-result';

/** A fake `Storage` that keeps values in memory. */
function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: () => null,
    removeItem: (key: string) => {
      values.delete(key);
    },
    setItem: (key: string, value: string) => {
      values.set(key, value);
    }
  } as Storage;
}

/** A fake `Storage` whose every call throws, as a locked-down or full browser store does. */
function throwingStorage(): Storage {
  const fail = () => {
    throw new Error('storage unavailable');
  };
  return {
    get length() {
      return 0;
    },
    clear: fail,
    getItem: fail,
    key: fail,
    removeItem: fail,
    setItem: fail
  } as unknown as Storage;
}

describe('decideReaction', () => {
  // Breaks if the Familiar celebrates when there is no result at all.
  it('never reacts when there is no latest result', () => {
    expect(decideReaction('run-1', null)).toEqual({
      react: false,
      nextMarker: 'run-1'
    });
    expect(decideReaction(null, null)).toEqual({
      react: false,
      nextMarker: null
    });
  });

  // Breaks if a first visit shouts about an old result instead of storing it quietly.
  it('stores the id on a first visit and stays calm', () => {
    expect(decideReaction(null, 'run-1')).toEqual({
      react: false,
      nextMarker: 'run-1'
    });
  });

  // Breaks if the same result reacts again on every page load.
  it('does not react to a result that was already seen', () => {
    expect(decideReaction('run-1', 'run-1')).toEqual({
      react: false,
      nextMarker: 'run-1'
    });
  });

  // Breaks if a genuinely new result is ignored, or the marker is not moved to it.
  it('reacts to a new result and moves the marker to it', () => {
    expect(decideReaction('run-1', 'run-2')).toEqual({
      react: true,
      nextMarker: 'run-2'
    });
  });
});

describe('markerKey', () => {
  // Breaks if the stored key changes shape, which would forget every visitor's marker.
  it('namespaces the marker by user key', () => {
    expect(markerKey('user-42')).toBe('counterspell:familiar-seen:user-42');
  });
});

describe('localStorageMarkerStore', () => {
  // Breaks if a marker written for one user is read back for another user.
  it('keeps each user key separate', () => {
    const store = localStorageMarkerStore(memoryStorage());
    store.write('user-a', 'run-1');
    expect(store.read('user-a')).toBe('run-1');
    expect(store.read('user-b')).toBeNull();
  });

  // Breaks if a missing user id still writes a shared key that every anonymous visitor would share.
  it('skips reads and writes when there is no user key', () => {
    const storage = memoryStorage();
    const store = localStorageMarkerStore(storage);
    store.write(null, 'run-1');
    expect(store.read(null)).toBeNull();
    expect(storage.length).toBe(0);
  });

  // Breaks if a full or blocked store crashes the dashboard (requirement 9.6 and the try/catch rule).
  it('reads null and writes quietly when storage throws', () => {
    const store = localStorageMarkerStore(throwingStorage());
    expect(() => store.write('user-a', 'run-1')).not.toThrow();
    expect(store.read('user-a')).toBeNull();
  });

  // Breaks if an absent storage object (for example during server rendering) throws.
  it('reads null and writes quietly when there is no storage at all', () => {
    const store = localStorageMarkerStore(undefined);
    expect(() => store.write('user-a', 'run-1')).not.toThrow();
    expect(store.read('user-a')).toBeNull();
  });

  // Breaks if the reaction decision cannot be driven from the stored marker, which is the whole point of the store.
  it('feeds decideReaction across a reload', () => {
    const store = localStorageMarkerStore(memoryStorage());
    const first = decideReaction(store.read('user-a'), 'run-1');
    store.write('user-a', first.nextMarker ?? '');
    const second = decideReaction(store.read('user-a'), 'run-1');
    expect(first.react).toBe(false);
    expect(second.react).toBe(false);
  });
});
