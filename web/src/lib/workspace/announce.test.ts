import { describe, expect, it } from 'vitest';
import { announcement, type AnnouncementInput } from './announce';

const base: AnnouncementInput = {
  phase: 'idle',
  stage: undefined,
  attempt: 1,
  terminal: undefined,
  ghostFound: false,
  failure: null
};

describe('announcement', () => {
  it('says run started when the run is being sent', () => {
    expect(announcement({ ...base, phase: 'starting' })).toBe('Run started.');
  });

  it('says queued, preparing, running tests and judging for each stage', () => {
    expect(announcement({ ...base, phase: 'streaming', stage: 'queued' })).toBe(
      'Queued.'
    );
    expect(
      announcement({ ...base, phase: 'streaming', stage: 'preparing' })
    ).toBe('Preparing.');
    expect(
      announcement({ ...base, phase: 'streaming', stage: 'running' })
    ).toBe('Running tests.');
    expect(
      announcement({ ...base, phase: 'streaming', stage: 'judging' })
    ).toBe('Judging.');
  });

  it('says restarted with the attempt number', () => {
    expect(
      announcement({ ...base, phase: 'streaming', stage: 'queued', attempt: 2 })
    ).toBe('Restarted, attempt 2.');
  });

  it('says counterexample found when a ghost arrives', () => {
    expect(
      announcement({ ...base, phase: 'streaming', ghostFound: true })
    ).toBe('Counterexample found.');
  });

  it('says finished with the outcome heading', () => {
    const terminal = {
      kind: 'done' as const,
      verdict: 'accepted' as const,
      passed: 3,
      total: 3,
      score: 100
    };
    expect(announcement({ ...base, phase: 'finished', terminal })).toBe(
      'Finished: Accepted.'
    );
  });

  it('speaks a failure text as it is', () => {
    expect(
      announcement({ ...base, failure: 'The run could not be sent.' })
    ).toBe('The run could not be sent.');
  });
});
