import { describe, expect, it } from 'vitest';
import { offeredLanguages, runGate, type RunGateInput } from './run-gate';

const ready: RunGateInput = {
  languagesOffered: 2,
  editorState: 'ready',
  inProgress: false,
  sourceBytes: 10,
  maxSourceBytes: 65536,
  retryAt: null,
  now: 1_000_000
};

describe('runGate', () => {
  // Requirement 12.6: enabled when every condition passes.
  it('is enabled when every condition passes', () => {
    expect(runGate(ready)).toEqual({ enabled: true, reason: null });
  });
  // Requirement 7.5: no enabled language.
  it('gives the no-language reason first', () => {
    expect(
      runGate({ ...ready, languagesOffered: 0, editorState: 'loading' }).reason
    ).toBe('No language is enabled for this spell');
  });
  // Requirement 12.8: the editor must be ready.
  it('waits while the editor loads', () => {
    expect(runGate({ ...ready, editorState: 'loading' })).toEqual({
      enabled: false,
      reason: 'The editor is still loading'
    });
  });
  // Requirement 12.6: one run at a time.
  it('is disabled while a run is in progress', () => {
    expect(runGate({ ...ready, inProgress: true }).reason).toBe(
      'A run is in progress'
    );
  });
  // Requirement 12.7: the size reason names both byte counts.
  it('names both byte counts when the source is too large', () => {
    const gate = runGate({ ...ready, sourceBytes: 70000 });
    expect(gate.enabled).toBe(false);
    expect(gate.reason).toBe(
      'Your code is 70000 bytes; the limit is 65536 bytes'
    );
  });
  // Requirement 17.2: the rate-limit wait rounds up to whole seconds.
  it('shows the wait until the rate limit ends', () => {
    expect(
      runGate({ ...ready, retryAt: 1_004_200, now: 1_000_000 }).reason
    ).toBe('Wait 5 s before running again');
  });
  it('enables again once the wait is over', () => {
    expect(
      runGate({ ...ready, retryAt: 999_000, now: 1_000_000 }).enabled
    ).toBe(true);
  });
});

describe('offeredLanguages', () => {
  // Requirement 12.2: API order, only enabled ids.
  it('keeps the API order and only the enabled ids', () => {
    const all = [
      { id: 'python', displayName: 'Python', maxSourceBytes: 65536 },
      { id: 'javascript', displayName: 'JavaScript', maxSourceBytes: 65536 },
      { id: 'java', displayName: 'Java', maxSourceBytes: 65536 }
    ];
    expect(
      offeredLanguages(all, ['javascript', 'python']).map((l) => l.id)
    ).toEqual(['python', 'javascript']);
  });
});
