// Feature: workspace-v3, Property 14: the Ghost Engine card moves only on ghost events
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  applyEvent,
  initialRunState,
  type RunStreamState
} from '../runs/reducer';
import type { RunEventEnvelope } from '../runs/types';
import { ghostCardModel } from './ghost-card';

const envelopeArb = fc.oneof(
  fc.constant<RunEventEnvelope['payload']>({ kind: 'compiling' }),
  fc.constant<RunEventEnvelope['payload']>({
    kind: 'ghost_hunting'
  } as RunEventEnvelope['payload']),
  fc.constant<RunEventEnvelope['payload']>({
    kind: 'done',
    verdict: 'wrong_answer',
    passed: 0,
    total: 1,
    score: 0
  } as RunEventEnvelope['payload'])
);

describe('Property 14: the Ghost Engine card moves only on ghost events', () => {
  it('is sleeping before any hunt, found only after a ghost, and not_found only after a terminal', () => {
    fc.assert(
      fc.property(fc.array(envelopeArb, { maxLength: 8 }), (payloads) => {
        let state: RunStreamState = initialRunState('run-p14');
        let huntSeen = false;
        for (const [index, payload] of payloads.entries()) {
          const before = state;
          state = applyEvent(state, {
            runId: 'run-p14',
            seq: index + 1,
            attempt: 1,
            payload
          } as unknown as RunEventEnvelope);
          if (payload.kind === 'ghost_hunting') huntSeen = true;
          const model = ghostCardModel({
            mode: 'submit',
            phase: 'streaming',
            stream: state
          });
          if (model.state === 'found') expect(state.ghost).toBeDefined();
          if (model.state === 'not_found') {
            expect(state.terminal).toBeDefined();
            expect(huntSeen).toBe(true);
          }
          if (!huntSeen) expect(model.state).toBe('sleeping');
          if (before.terminal !== undefined) expect(state).toBe(before);
        }
      }),
      { numRuns: 100 }
    );
  });
});
