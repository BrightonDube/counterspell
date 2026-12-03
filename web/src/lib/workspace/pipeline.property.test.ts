// Feature: workspace-v3, Property 2: pipeline steps move forward only through real events
// Feature: workspace-v3, Property 3: the running label counts reported rows
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { applyEvent, initialRunState, RUN_STAGES } from '../runs/reducer';
import { parseEventEnvelope } from '../runs/types';
import {
  fixtureMessages,
  RUN_FIXTURES,
  type FixtureName
} from './__fixtures__/run-events';
import { pipelineModel, runningLabel, type StepState } from './pipeline';

const NAMES = Object.keys(RUN_FIXTURES) as FixtureName[];

describe('Property 2: pipeline shape', () => {
  it('has at most one active and one stopped step, and done completes all four', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...NAMES),
        fc.nat({ max: 12 }),
        fc.constantFrom('run' as const, 'submit' as const),
        (name, cut, mode) => {
          const messages = fixtureMessages(name).slice(0, cut);
          const stream = messages.reduce(
            (s, m) => applyEvent(s, parseEventEnvelope(m.eventName, m.rawData)),
            initialRunState('run-1')
          );
          const model = pipelineModel({
            phase: 'streaming',
            mode,
            stream,
            view: undefined,
            sampleCount: 3,
            reconnecting: false
          });
          const states: StepState[] = model.steps.map((step) => step.state);
          expect(
            states.filter((s) => s === 'active').length
          ).toBeLessThanOrEqual(1);
          expect(
            states.filter((s) => s === 'stopped').length
          ).toBeLessThanOrEqual(1);
          if (stream.terminal?.kind === 'done')
            expect(states).toEqual([
              'complete',
              'complete',
              'complete',
              'complete'
            ]);
          if (stream.terminal?.kind === 'error') {
            const stageAt = RUN_STAGES.indexOf(stream.stage ?? 'queued');
            expect(states[stageAt]).toBe('stopped');
          }
          // A step never reads "complete" beyond the furthest stage the reducer reached.
          const furthest = RUN_STAGES.indexOf(stream.stage ?? 'queued');
          if (stream.terminal === undefined) {
            states.forEach((state, index) => {
              if (state === 'complete') expect(index).toBeLessThan(furthest);
            });
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 3: running label', () => {
  it('uses the reported row count n, and the sample total only for Run', () => {
    fc.assert(
      fc.property(
        fc.nat({ max: 50 }),
        fc.nat({ max: 50 }),
        fc.constantFrom('run' as const, 'submit' as const),
        (n, m, mode) => {
          const label = runningLabel(n, mode, m);
          if (n === 0) expect(label).toBe('Running tests');
          else if (mode === 'run')
            expect(label).toBe(`Running tests (${n} of ${m})`);
          else expect(label).toBe(`Running tests (${n} done)`);
        }
      ),
      { numRuns: 100 }
    );
  });
});
