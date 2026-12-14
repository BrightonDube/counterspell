// dashboard-grimoire-v3 T53 (Requirements 16.1, 16.2, 16.4). Expected names are the spec's literal strings.
import { describe, expect, it } from 'vitest';
import { statusIcon } from './status-icon';

describe('statusIcon', () => {
  it('names each status in plain words', () => {
    expect(statusIcon('unattempted')).toEqual({
      kind: 'unattempted',
      label: 'Not attempted'
    });
    expect(statusIcon('attempted')).toEqual({
      kind: 'attempted',
      label: 'Attempted'
    });
    expect(statusIcon('solved')).toEqual({ kind: 'solved', label: 'Solved' });
  });

  it('tells an anonymous caller to sign in, with the unlit candle', () => {
    expect(statusIcon(null)).toEqual({
      kind: 'unattempted',
      label: 'Sign in to track progress'
    });
  });
});
