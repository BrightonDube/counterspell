// Page-wide recovery for an editor that keeps failing to load. The editor panel remounts when the learner
// moves to another problem, so the failure count lives here, not in the panel. After a second failure in a
// row the page reloads once, which starts Vite's preload cache from scratch. A sessionStorage timestamp
// stops a reload loop: at most one automatic reload per minute. Drafts are written before any reload.

export const RELOAD_GUARD_KEY = 'counterspell:editor-reload-at';
export const RELOAD_GUARD_MS = 60_000;

/** The part of the Web Storage API the guard uses. sessionStorage satisfies it. */
export interface GuardStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface EditorRecoveryOptions {
  reload: () => void;
  /** Returns sessionStorage, or null when the browser blocks it. Called lazily, never at import time. */
  storage: () => GuardStorage | null;
  now: () => number;
}

/**
 * What the panel should do after a failure: show Try again, wait for the reload that already started, or
 * show Reload page because an automatic reload happened less than a minute ago.
 */
export type FailureOutcome = 'retry' | 'reloading' | 'blocked';

export interface EditorRecovery {
  /** Records a load failure. `saveDrafts` runs synchronously before any reload. */
  failed(saveDrafts: () => void): FailureOutcome;
  /** Records a successful load, so the next failure starts the count again. */
  ready(): void;
  /** Reloads on the learner's request. Drafts are written first. */
  reloadNow(saveDrafts: () => void): void;
}

export function createEditorRecovery(
  options: EditorRecoveryOptions
): EditorRecovery {
  let failures = 0;

  function readStorage(): GuardStorage | null {
    try {
      return options.storage();
    } catch {
      return null;
    }
  }

  /** Claims the one automatic reload allowed per minute. Without storage the loop cannot be guarded, so no. */
  function claimAutoReload(): boolean {
    const storage = readStorage();
    if (!storage) return false;
    try {
      const last = Number(storage.getItem(RELOAD_GUARD_KEY));
      const now = options.now();
      if (Number.isFinite(last) && last > 0 && now - last < RELOAD_GUARD_MS) {
        return false;
      }
      storage.setItem(RELOAD_GUARD_KEY, String(now));
      return true;
    } catch {
      return false;
    }
  }

  return {
    failed(saveDrafts) {
      failures += 1;
      if (failures < 2) return 'retry';
      if (!claimAutoReload()) return 'blocked';
      saveDrafts();
      options.reload();
      return 'reloading';
    },
    ready() {
      failures = 0;
    },
    reloadNow(saveDrafts) {
      saveDrafts();
      options.reload();
    }
  };
}

/** The page's one recovery tracker. Browser globals are read only when a failure happens. */
export const editorRecovery = createEditorRecovery({
  reload: () => window.location.reload(),
  storage: () => window.sessionStorage,
  now: () => Date.now()
});
