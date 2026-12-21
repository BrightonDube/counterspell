// Tests for page-wide editor recovery: a second failure reloads once, a reload loop is blocked for a
// minute, and the learner's draft is in storage before any reload starts.
import { describe, expect, it, vi } from 'vitest';
import {
  RELOAD_GUARD_KEY,
  createEditorRecovery,
  type GuardStorage
} from './editor-recovery';
import { createDraftSaver, loadDraft } from './draft-store';

function memoryStorage(): GuardStorage & {
  data: Map<string, string>;
  removeItem(key: string): void;
} {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key)
  };
}

function setup(start = 1_000_000) {
  const session = memoryStorage();
  const reload = vi.fn();
  const recovery = createEditorRecovery({
    reload,
    storage: () => session,
    now: () => start
  });
  return { session, reload, recovery };
}

describe('editor recovery', () => {
  // Breaks if the first failure reloads the page instead of offering Try again.
  it('offers a retry after the first failure without reloading', () => {
    const { recovery, reload } = setup();
    expect(recovery.failed(() => {})).toBe('retry');
    expect(reload).not.toHaveBeenCalled();
  });

  // Breaks if a failed retry leaves the learner stuck, or the reload skips the draft write.
  it('writes drafts and reloads when the retry fails too', () => {
    const { recovery, reload, session } = setup();
    const order: string[] = [];
    reload.mockImplementation(() => order.push('reload'));
    recovery.failed(() => order.push('save'));
    expect(recovery.failed(() => order.push('save'))).toBe('reloading');
    expect(order).toEqual(['save', 'reload']);
    expect(session.data.get(RELOAD_GUARD_KEY)).toBe('1000000');
  });

  // Breaks if the pending debounced draft is still only in memory when the page reloads.
  it('has the pending draft in local storage before reload is called', () => {
    vi.useFakeTimers();
    try {
      const local = memoryStorage();
      const saver = createDraftSaver({
        storage: local,
        slug: 'two-sum',
        language: 'python',
        debounceMs: 400
      });
      saver.schedule('print("marker")');
      let savedAtReload: string | null = null;
      const recovery = createEditorRecovery({
        reload: () => {
          savedAtReload = loadDraft(local, 'two-sum', 'python')?.source ?? null;
        },
        storage: () => memoryStorage(),
        now: () => 5
      });
      recovery.failed(() => saver.flush());
      recovery.failed(() => saver.flush());
      expect(savedAtReload).toBe('print("marker")');
    } finally {
      vi.useRealTimers();
    }
  });

  // Breaks if a page that keeps failing reloads itself in a loop.
  it('blocks a second automatic reload within a minute', () => {
    const { session, reload } = setup();
    session.setItem(RELOAD_GUARD_KEY, '1000000');
    const recovery = createEditorRecovery({
      reload,
      storage: () => session,
      now: () => 1_000_000 + 59_999
    });
    recovery.failed(() => {});
    expect(recovery.failed(() => {})).toBe('blocked');
    expect(reload).not.toHaveBeenCalled();
  });

  // Breaks if the guard never expires, so a later failure can never recover by itself.
  it('allows another automatic reload once a minute has passed', () => {
    const { session, reload } = setup();
    session.setItem(RELOAD_GUARD_KEY, '1000000');
    const recovery = createEditorRecovery({
      reload,
      storage: () => session,
      now: () => 1_060_000
    });
    recovery.failed(() => {});
    expect(recovery.failed(() => {})).toBe('reloading');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  // Breaks if a browser that blocks sessionStorage can reload forever with no guard.
  it('does not reload automatically when session storage is unavailable', () => {
    const reload = vi.fn();
    const recovery = createEditorRecovery({
      reload,
      storage: () => {
        throw new Error('blocked');
      },
      now: () => 1
    });
    recovery.failed(() => {});
    expect(recovery.failed(() => {})).toBe('blocked');
    expect(reload).not.toHaveBeenCalled();
  });

  // Breaks if a success does not reset the count, so one later failure reloads the page at once.
  it('starts counting again after the editor loads', () => {
    const { recovery, reload } = setup();
    recovery.failed(() => {});
    recovery.ready();
    expect(recovery.failed(() => {})).toBe('retry');
    expect(reload).not.toHaveBeenCalled();
  });

  // Breaks if the Reload page button skips the draft write or is blocked by the loop guard.
  it('reloads on request, after writing drafts, even inside the guard window', () => {
    const { recovery, reload, session } = setup();
    session.setItem(RELOAD_GUARD_KEY, '1000000');
    const order: string[] = [];
    reload.mockImplementation(() => order.push('reload'));
    recovery.reloadNow(() => order.push('save'));
    expect(order).toEqual(['save', 'reload']);
  });
});
