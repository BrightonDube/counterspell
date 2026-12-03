import { describe, expect, it } from 'vitest';
import { applyEvent, initialRunState } from '../../runs/reducer';
import { parseEventEnvelope } from '../../runs/types';
import { fixtureMessages, RUN_FIXTURES, type FixtureName } from './run-events';

function reduce(name: FixtureName) {
  return fixtureMessages(name).reduce((state, message) => {
    const envelope = parseEventEnvelope(message.eventName, message.rawData);
    return applyEvent(state, envelope);
  }, initialRunState('run-1'));
}

describe('run event fixtures', () => {
  // Breaks if a recorded sequence stops parsing or reducing, which would hide a real contract change.
  it.each(Object.keys(RUN_FIXTURES) as FixtureName[])(
    '%s parses and reduces without error',
    (name) => {
      expect(() => reduce(name)).not.toThrow();
    }
  );

  it('accepted ends with an accepted verdict', () => {
    const state = reduce('accepted');
    expect(state.terminal).toMatchObject({ kind: 'done', verdict: 'accepted' });
  });

  it('internal_error is reported as an error, not as a wrong answer', () => {
    const state = reduce('internal_error');
    expect(state.status).toBe('internal_error');
    expect(state.terminal).toMatchObject({
      kind: 'error',
      code: 'retries_exhausted'
    });
  });

  it('restarted clears the rows from the first attempt', () => {
    const state = reduce('restarted');
    expect(state.attempt).toBe(2);
    expect(state.tests.map((row) => row.ordinal)).toEqual([1]);
  });

  it('ghost_found carries a ghost, and ghost_not_found does not', () => {
    expect(reduce('ghost_found').ghost).toBeDefined();
    expect(reduce('ghost_not_found').ghost).toBeUndefined();
  });

  it('submit_hidden rows carry no sample detail', () => {
    const rows = reduce('submit_hidden').tests;
    expect(rows.every((row) => row.sample === false)).toBe(true);
  });
});
