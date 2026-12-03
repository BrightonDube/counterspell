// Feature: workspace-v3, Property 13: the efficiency view states only measured facts
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { initialRunState, type RunStreamState } from '../runs/reducer';
import { efficiencyModel } from './efficiency-view';

const sizeArb = fc.integer({ min: 1, max: 1 << 20 });

describe('Property 13: efficiency view states only measured facts', () => {
  it('lists one point per announced size, with a median iff a matching bench_point arrived', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(sizeArb, { minLength: 0, maxLength: 6 }),
        fc.array(
          fc.record({
            n: sizeArb,
            medianNs: fc.integer({ min: 1, max: 10 ** 9 })
          }),
          { maxLength: 6 }
        ),
        (sizes, points) => {
          const stream: RunStreamState = {
            ...initialRunState('run-p'),
            terminal: {
              kind: 'done',
              verdict: 'accepted',
              passed: 1,
              total: 1,
              score: 100
            },
            benchSizes: sizes,
            benchPoints: points
          };
          const model = efficiencyModel({ phase: 'finished', stream });
          expect(model.points.map((p) => p.n)).toEqual(sizes);
          for (const row of model.points) {
            const measured = points.some((p) => p.n === row.n);
            expect(row.median !== null).toBe(measured);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('has a fact only after a complexity event, and never says "optimal"', () => {
    fc.assert(
      fc.property(
        fc.option(
          fc.record({
            measuredClass: fc.constantFrom(
              '1',
              'log n',
              'n',
              'n log n',
              'n^2',
              'n^3',
              '2^n'
            ),
            confidence: fc.constantFrom('low', 'medium', 'high'),
            reference: fc.constantFrom('1', 'log n', 'n', 'n log n', 'n^2'),
            ratioVsBaseline: fc.option(
              fc.double({ min: 0.1, max: 10, noNaN: true }),
              { nil: null }
            )
          }),
          { nil: undefined }
        ),
        (complexity) => {
          const stream: RunStreamState = {
            ...initialRunState('run-q'),
            terminal: {
              kind: 'done',
              verdict: 'accepted',
              passed: 1,
              total: 1,
              score: 100
            },
            benchSizes: [256],
            complexity
          };
          const model = efficiencyModel({ phase: 'finished', stream });
          expect(model.fact !== null).toBe(complexity !== undefined);
          const text = JSON.stringify(model).toLowerCase();
          expect(text.includes('optimal')).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});
