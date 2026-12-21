import { describe, expect, it } from 'vitest';
import {
  applyEvent,
  initialRunState,
  type RunStreamState
} from '../runs/reducer';
import type { PublicTest, RunView } from '../runs/types';
import { OUTPUT_DISPLAY_CHARS } from './test-rows';
import {
  EMPTY_TEXT,
  resultRows,
  type RowsInput,
  type SampleInput
} from './result-rows';

const samples: SampleInput[] = [
  { input: [1, 2], expected: 3 },
  { input: [4, 5], expected: 9 },
  { input: [0, 0], expected: 0 }
];

const sampleTest = (
  ordinal: number,
  verdict: PublicTest['verdict'],
  got = '3'
): PublicTest => ({
  sample: true,
  ordinal,
  verdict,
  timeMs: 4,
  input: '[1, 2]',
  expected: '3',
  got
});

const hiddenTest = (
  ordinal: number,
  verdict: PublicTest['verdict']
): PublicTest => ({
  sample: false,
  ordinal,
  verdict,
  timeMs: 9
});

function streamWith(
  tests: PublicTest[],
  status: RunStreamState['status']
): RunStreamState {
  let state = initialRunState('run-1');
  tests.forEach((test, index) => {
    state = applyEvent(state, {
      seq: index + 1,
      attempt: 1,
      event: 'test',
      payload: { kind: 'test', test }
    });
  });
  return { ...state, status };
}

const base: RowsInput = {
  phase: 'streaming',
  mode: 'run',
  stream: undefined,
  view: undefined,
  previous: undefined,
  samples
};

describe('resultRows', () => {
  // Requirement 15.1
  it('shows the empty state before any run', () => {
    const model = resultRows({ ...base, phase: 'idle' });
    expect(model.kind).toBe('empty');
    expect(EMPTY_TEXT).toBe(
      'No run yet. Run samples or submit to see results here.'
    );
  });

  // Requirement 15.3: a Run shows one row per sample, the lowest unreported is Running, the rest Queued.
  it('shows one row per sample for a Run, with the next one Running and the rest Queued', () => {
    const model = resultRows({
      ...base,
      stream: streamWith([sampleTest(1, 'pass')], 'running')
    });
    expect(model.rows.map((row) => [row.ordinal, row.state])).toEqual([
      [1, 'reported'],
      [2, 'running'],
      [3, 'queued']
    ]);
    expect(model.rows[2].label).toBe('Queued');
  });

  // Requirement 15.4: a Submit shows only rows a test event reported.
  it('shows only reported rows for a Submit', () => {
    const model = resultRows({
      ...base,
      mode: 'submit',
      stream: streamWith([hiddenTest(1, 'pass')], 'running')
    });
    expect(model.rows.map((row) => row.ordinal)).toEqual([1]);
    expect(model.rows[0].verdict).toBe('pass');
  });

  // Requirement 15.8: finished shows the summary.
  it('shows "n of m passed" once the run is finished', () => {
    const view = {
      passed: 2,
      total: 3,
      tests: [
        sampleTest(1, 'pass'),
        sampleTest(2, 'pass'),
        hiddenTest(3, 'wrong_answer')
      ]
    } as unknown as RunView;
    const model = resultRows({ ...base, phase: 'finished', view });
    expect(model.kind).toBe('final');
    expect(model.summary).toBe('2 of 3 passed');
    expect(model.rows[2].label).toBe('Wrong answer');
  });

  // Requirement 15.5: long sample output is marked truncated.
  it('marks a sample row whose output is over the display cap as truncated', () => {
    const long = 'x'.repeat(OUTPUT_DISPLAY_CHARS + 1);
    const model = resultRows({
      ...base,
      mode: 'submit',
      stream: streamWith(
        [
          {
            ...(sampleTest(1, 'pass') as Extract<PublicTest, { sample: true }>),
            got: long
          }
        ],
        'running'
      )
    });
    expect(model.rows[0].sample?.truncated).toBe(true);
  });

  // Requirement 15.6: hidden rows carry no sample detail.
  it('gives hidden rows no sample detail', () => {
    const model = resultRows({
      ...base,
      mode: 'submit',
      stream: streamWith([hiddenTest(1, 'pass')], 'running')
    });
    expect(model.rows[0].sample).toBeNull();
  });

  // Requirement 15.9: the previous rows stay until the new run reports something.
  it('keeps the previous finished rows, labelled, until the first test arrives', () => {
    const previous = { tests: [sampleTest(1, 'pass')] } as unknown as RunView;
    const model = resultRows({ ...base, phase: 'starting', previous });
    expect(model.kind).toBe('previous');
    expect(model.previousLabel).toBe('Previous run');
    expect(model.rows).toHaveLength(1);
  });
});
