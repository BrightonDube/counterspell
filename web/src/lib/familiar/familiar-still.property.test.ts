// Feature: workspace-v3, Property 15: the Familiar still changes only on measured mood events
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  applyEvent,
  initialRunState,
  type RunStreamState
} from '../runs/reducer';
import type { RunEventEnvelope } from '../runs/types';
import { familiarStill } from './familiar-still';

const payloadArb = fc.oneof(
  fc.record({
    kind: fc.constant('familiar'),
    familiar: fc.record({
      mood: fc.constantFrom(1, 2, 3, 4, 5),
      reason: fc.string({ maxLength: 20 }),
      layer: fc.constant('measured')
    })
  }),
  fc.constant({ kind: 'restarted' }),
  fc.constant({ kind: 'compiling' }),
  fc.constant({
    kind: 'test',
    test: { sample: false, ordinal: 1, verdict: 'pass', timeMs: 1 }
  })
);

describe('Property 15: the Familiar still changes only on measured mood events', () => {
  it('matches the last measured mood since the last restart, and nothing else changes it', () => {
    fc.assert(
      fc.property(fc.array(payloadArb, { maxLength: 10 }), (payloads) => {
        let state: RunStreamState = initialRunState('r15');
        let expected: number | null = null;
        for (const [index, payload] of payloads.entries()) {
          state = applyEvent(state, {
            runId: 'r15',
            seq: index + 1,
            attempt: 1,
            payload
          } as unknown as RunEventEnvelope);
          if (payload.kind === 'familiar') expected = payload.familiar.mood;
          if (payload.kind === 'restarted') expected = null;
          const still = familiarStill(state);
          if (expected === null) expect(still.kind).toBe('neutral');
          else expect(still).toMatchObject({ kind: 'mood', mood: expected });
        }
      }),
      { numRuns: 100 }
    );
  });
});
