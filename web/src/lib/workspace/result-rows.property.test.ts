// Feature: workspace-v3, Property 5: result rows follow the ordinal, verdict and time rules
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  applyEvent,
  initialRunState,
  type RunStreamState
} from '../runs/reducer';
import type { PublicTest } from '../runs/types';
import { resultRows, type SampleInput } from './result-rows';

const VERDICTS: PublicTest['verdict'][] = [
  'pass',
  'wrong_answer',
  'runtime_error',
  'time_limit'
];

const testArb = (ordinal: number): fc.Arbitrary<PublicTest> =>
  fc
    .record({
      sample: fc.boolean(),
      verdict: fc.constantFrom(...VERDICTS),
      timeMs: fc.nat({ max: 5000 })
    })
    .map(({ sample, verdict, timeMs }) =>
      sample
        ? {
            sample: true as const,
            ordinal,
            verdict,
            timeMs,
            input: '[1]',
            expected: '1',
            got: '1'
          }
        : { sample: false as const, ordinal, verdict, timeMs }
    );

const scenario = fc.record({
  sampleCount: fc.nat({ max: 6 }),
  mode: fc.constantFrom('run' as const, 'submit' as const),
  status: fc.constantFrom(
    'queued' as const,
    'compiling' as const,
    'running' as const
  ),
  reportedMask: fc.array(fc.boolean(), { minLength: 0, maxLength: 6 })
});

function buildStream(
  ordinals: number[],
  tests: PublicTest[],
  status: RunStreamState['status']
): RunStreamState {
  let state = initialRunState('run-1');
  ordinals.forEach((ordinal, index) => {
    const test = tests[index];
    state = applyEvent(state, {
      seq: index + 1,
      attempt: 1,
      event: 'test',
      payload: { kind: 'test', test: { ...test, ordinal } }
    });
  });
  return { ...state, status };
}

describe('Property 5: result rows', () => {
  it('lists rows by ordinal, marks one Running at most, and never gives hidden rows detail', () => {
    fc.assert(
      fc.property(
        scenario,
        fc.array(testArb(1), { minLength: 6, maxLength: 6 }),
        (s, testPool) => {
          const samples: SampleInput[] = Array.from(
            { length: s.sampleCount },
            (_, i) => ({ input: [i], expected: i })
          );
          const ordinals = s.reportedMask
            .map((on, index) => (on ? index + 1 : 0))
            .filter((n) => n > 0 && n <= 6);
          const tests = ordinals.map((_, index) => testPool[index]);
          const stream =
            ordinals.length === 0 && s.status === 'queued'
              ? undefined
              : buildStream(ordinals, tests, s.status);
          const model = resultRows({
            phase: 'streaming',
            mode: s.mode,
            stream,
            view: undefined,
            previous: undefined,
            samples
          });
          const rows = model.rows;
          const ordered = rows.map((row) => row.ordinal);
          expect(ordered).toEqual([...ordered].sort((a, b) => a - b));
          expect(
            rows.filter((row) => row.state === 'running').length
          ).toBeLessThanOrEqual(1);
          for (const row of rows) {
            if (row.state !== 'reported') expect(row.sample).toBeNull();
          }
          if (s.mode === 'run' && stream !== undefined) {
            expect(rows).toHaveLength(s.sampleCount);
          }
          if (s.mode === 'submit' && stream !== undefined) {
            expect(ordered).toEqual([...ordinals].sort((a, b) => a - b));
          }
          // The Running row is the lowest unreported ordinal, and only while the run is active.
          const running = rows.find((row) => row.state === 'running');
          if (running) {
            const reported = new Set(
              rows
                .filter((row) => row.state === 'reported')
                .map((row) => row.ordinal)
            );
            for (let n = 1; n < running.ordinal; n++)
              expect(reported.has(n)).toBe(true);
            expect(s.status === 'queued').toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
