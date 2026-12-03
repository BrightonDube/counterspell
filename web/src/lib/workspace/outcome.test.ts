import { describe, expect, it } from 'vitest';
import type { TerminalPayload } from '../runs/reducer';
import type { PublicTest } from '../runs/types';
import { outcomeModel } from './outcome';

const done = (verdict: string, passed = 1, total = 3): TerminalPayload =>
  ({ kind: 'done', verdict, passed, total, score: 0 }) as TerminalPayload;
const failed = (
  code: string,
  message = 'Something went wrong.'
): TerminalPayload => ({ kind: 'error', code, message }) as TerminalPayload;
const row = (
  ordinal: number,
  verdict: PublicTest['verdict'],
  sample = true
): PublicTest =>
  sample
    ? {
        sample: true,
        ordinal,
        verdict,
        timeMs: 3,
        input: '1',
        expected: '2',
        got: '3'
      }
    : { sample: false, ordinal, verdict, timeMs: 3 };

describe('outcomeModel headings and actions', () => {
  // Requirement 16.1
  it('shows Accepted with the pass icon and the passed count', () => {
    const model = outcomeModel(done('accepted', 3, 3), []);
    expect(model).toMatchObject({
      heading: 'Accepted',
      icon: 'pass',
      passedLine: '3 of 3',
      runAgain: false
    });
  });
  // Requirement 16.2
  it('shows Wrong answer with the failing ordinals', () => {
    const model = outcomeModel(done('wrong_answer'), [
      row(2, 'wrong_answer'),
      row(1, 'pass')
    ]);
    expect(model).toMatchObject({
      heading: 'Wrong answer',
      icon: 'fail',
      failingOrdinals: [2]
    });
  });
  // Requirement 16.3
  it('shows Runtime error and notes hidden failures', () => {
    const model = outcomeModel(done('runtime_error'), [
      row(1, 'runtime_error', false)
    ]);
    expect(model.heading).toBe('Runtime error');
    expect(model.note).toBe('Hidden tests show no output.');
  });
  // Requirement 16.4
  it('selects the Console tab for a compile error', () => {
    const model = outcomeModel(done('compile_error', 0, 3), []);
    expect(model).toMatchObject({
      heading: 'Compile error',
      selectTab: 'console',
      runAgain: false
    });
  });
  // Requirement 16.5
  it('offers Run again for a time limit, with failing ordinals', () => {
    const model = outcomeModel(done('time_limit', 0, 2), [
      row(1, 'time_limit', false)
    ]);
    expect(model).toMatchObject({
      heading: 'Time limit exceeded',
      runAgain: true,
      failingOrdinals: [1]
    });
  });
  // Requirement 16.6
  it('shows memory and output limits in words', () => {
    expect(outcomeModel(done('memory_limit'), []).heading).toBe(
      'Memory limit exceeded'
    );
    expect(outcomeModel(done('output_limit'), []).heading).toBe(
      'Output limit exceeded'
    );
  });
  // Requirement 16.7
  it('shows the internal error heading with Run again and the stopped icon, never the wrong-answer icon', () => {
    const model = outcomeModel(failed('retries_exhausted'), []);
    expect(model).toMatchObject({
      heading: 'Internal error (not a wrong answer)',
      icon: 'stopped',
      runAgain: true,
      message: 'Something went wrong.'
    });
  });
  // Requirement 16.8
  it('shows Run failed with the plain message for any other error', () => {
    const model = outcomeModel(failed('expired', 'The run expired.'), []);
    expect(model).toMatchObject({
      heading: 'Run failed',
      runAgain: true,
      message: 'The run expired.'
    });
  });
});
