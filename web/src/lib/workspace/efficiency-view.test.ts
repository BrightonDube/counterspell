import { describe, expect, it } from 'vitest';
import { initialRunState, type RunStreamState } from '../runs/reducer';
import { efficiencyModel, formatNs } from './efficiency-view';

function streamWith(patch: Partial<RunStreamState>): RunStreamState {
  return { ...initialRunState('run-1'), ...patch };
}

const passed = {
  kind: 'done' as const,
  verdict: 'accepted' as const,
  passed: 3,
  total: 3,
  score: 100
};

describe('formatNs boundaries', () => {
  it('keeps nanoseconds below one microsecond', () => {
    expect(formatNs(999)).toBe('999 ns');
  });
  it('switches to microseconds at 1 µs', () => {
    expect(formatNs(1_000)).toBe('1 µs');
    expect(formatNs(840_000)).toBe('840 µs');
  });
  it('switches to milliseconds at 1 ms', () => {
    expect(formatNs(1_000_000)).toBe('1.0 ms');
    expect(formatNs(12_300_000)).toBe('12.3 ms');
  });
  it('switches to seconds at 1 s', () => {
    expect(formatNs(1_000_000_000)).toBe('1.00 s');
    expect(formatNs(1_200_000_000)).toBe('1.20 s');
  });
});

describe('efficiencyModel states', () => {
  it('asks for a passing Submit before any run', () => {
    const model = efficiencyModel({ phase: 'idle' });
    expect(model.kind).toBe('idle');
    expect(model.text).toBe(
      'Submit a passing solution to measure how it scales.'
    );
  });

  it('says timing runs only after every test passes', () => {
    const model = efficiencyModel({
      phase: 'finished',
      stream: streamWith({
        terminal: {
          kind: 'done',
          verdict: 'wrong_answer',
          passed: 1,
          total: 3,
          score: 0
        }
      })
    });
    expect(model.kind).toBe('not_accepted');
    expect(model.text).toBe('Timing runs only after every test passes.');
  });

  it('says correctness only when an accepted run has no bench', () => {
    const model = efficiencyModel({
      phase: 'finished',
      stream: streamWith({ terminal: passed })
    });
    expect(model.kind).toBe('no_bench');
    expect(model.text).toBe(
      'Correctness only. This problem has no timing check.'
    );
  });

  it('has no fact until a complexity event arrives', () => {
    const model = efficiencyModel({
      phase: 'streaming',
      stream: streamWith({ benchSizes: [256, 512], terminal: undefined })
    });
    expect(model.fact).toBeNull();
  });

  it('marks the result as matching when the class equals the reference', () => {
    const model = efficiencyModel({
      phase: 'finished',
      stream: streamWith({
        terminal: passed,
        benchSizes: [256],
        complexity: {
          measuredClass: 'n',
          confidence: 'high',
          reference: 'n',
          ratioVsBaseline: null
        }
      })
    });
    expect(model.kind).toBe('measured');
    expect(model.fact?.matches).toBe(true);
    expect(model.text).toBe('Matches reference complexity');
  });

  it('does not claim a match when the class differs from the reference', () => {
    const model = efficiencyModel({
      phase: 'finished',
      stream: streamWith({
        terminal: passed,
        benchSizes: [256],
        complexity: {
          measuredClass: 'n^2',
          confidence: 'medium',
          reference: 'n',
          ratioVsBaseline: 1.3
        }
      })
    });
    expect(model.fact?.matches).toBe(false);
    expect(model.fact?.looks).toBe('Looks O(n^2)');
    expect(model.fact?.reference).toBe('Reference O(n)');
    expect(model.fact?.ratio).toBe('1.3× the same-language baseline');
  });

  it('lists one point per announced size and fills only the measured ones', () => {
    const model = efficiencyModel({
      phase: 'streaming',
      stream: streamWith({
        terminal: undefined,
        benchSizes: [256, 512],
        benchPoints: [{ n: 512, medianNs: 1_500 }]
      })
    });
    expect(model.points).toEqual([
      { n: 256, median: null },
      { n: 512, median: '2 µs' }
    ]);
  });
});
