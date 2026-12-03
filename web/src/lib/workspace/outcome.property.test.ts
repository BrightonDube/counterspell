// Feature: workspace-v3, Property 6: outcome heading, failing rows and actions follow the verdict
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { TerminalPayload } from '../runs/reducer';
import type { PublicTest } from '../runs/types';
import { outcomeModel } from './outcome';

const VERDICTS = [
  'accepted',
  'wrong_answer',
  'runtime_error',
  'compile_error',
  'time_limit',
  'memory_limit',
  'output_limit'
];
const TEST_VERDICTS: PublicTest['verdict'][] = [
  'pass',
  'wrong_answer',
  'runtime_error',
  'time_limit'
];

const testArb = fc
  .tuple(fc.nat({ max: 30 }), fc.constantFrom(...TEST_VERDICTS), fc.boolean())
  .map(([ordinal, verdict, sample]): PublicTest =>
    sample
      ? {
          sample: true,
          ordinal: ordinal + 1,
          verdict,
          timeMs: 1,
          input: '1',
          expected: '1',
          got: '1'
        }
      : { sample: false, ordinal: ordinal + 1, verdict, timeMs: 1 }
  );

const terminalArb: fc.Arbitrary<TerminalPayload> = fc.oneof(
  fc
    .record({
      verdict: fc.constantFrom(...VERDICTS),
      passed: fc.nat({ max: 9 }),
      total: fc.nat({ max: 9 })
    })
    .map(
      (v) =>
        ({
          kind: 'done',
          verdict: v.verdict,
          passed: v.passed,
          total: v.total,
          score: 0
        }) as TerminalPayload
    ),
  fc
    .constantFrom('retries_exhausted', 'expired', 'other')
    .map((code) => ({ kind: 'error', code, message: 'm' }) as TerminalPayload)
);

describe('Property 6: outcome model', () => {
  it('lists failing ordinals ascending, never shows wrong-answer for infrastructure errors, and picks the tab and action by verdict', () => {
    fc.assert(
      fc.property(
        terminalArb,
        fc.array(testArb, { maxLength: 12 }),
        (terminal, tests) => {
          const model = outcomeModel(terminal, tests);
          const failing = model.failingOrdinals;
          expect(failing).toEqual([...failing].sort((a, b) => a - b));
          expect(failing).toEqual(
            tests
              .filter((t) => t.verdict !== 'pass')
              .map((t) => t.ordinal)
              .sort((a, b) => a - b)
          );
          if (
            terminal.kind === 'error' &&
            terminal.code === 'retries_exhausted'
          ) {
            expect(model.heading).not.toBe('Wrong answer');
            expect(model.icon).not.toBe('fail');
          }
          expect(model.selectTab === 'console').toBe(
            terminal.kind === 'done' && terminal.verdict === 'compile_error'
          );
          const runAgain =
            terminal.kind === 'error' ||
            (terminal.kind === 'done' && terminal.verdict === 'time_limit');
          expect(model.runAgain).toBe(runAgain);
        }
      ),
      { numRuns: 100 }
    );
  });
});
