// Feature: workspace-v3, Property 11: the revealed hint list only grows in order, with one pending rung
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  failRung,
  hydrate,
  initialLadder,
  markComplete,
  receiveRung,
  requestNext,
  type LadderState
} from './hint-ladder';

type Op =
  | { kind: 'request' }
  | { kind: 'reply'; rung: number }
  | { kind: 'fail'; rung: number }
  | { kind: 'hydrate'; upTo: number }
  | { kind: 'complete' };

const opArb: fc.Arbitrary<Op> = fc.oneof(
  fc.constant({ kind: 'request' } as Op),
  fc.record({
    kind: fc.constant('reply' as const),
    rung: fc.integer({ min: 1, max: 5 })
  }),
  fc.record({
    kind: fc.constant('fail' as const),
    rung: fc.integer({ min: 1, max: 5 })
  }),
  fc.record({
    kind: fc.constant('hydrate' as const),
    upTo: fc.integer({ min: 0, max: 5 })
  }),
  fc.constant({ kind: 'complete' } as Op)
);

describe('Property 11: hint ladder', () => {
  it('keeps revealed rungs ascending and unique, keeps them after failures, and stops after markComplete', () => {
    fc.assert(
      fc.property(fc.array(opArb, { maxLength: 25 }), (ops) => {
        let state: LadderState = initialLadder(5);
        let completed = false;
        for (const op of ops) {
          const before = state.revealed.map((h) => h.rung);
          if (op.kind === 'request') {
            const next = requestNext(state);
            if (completed) expect(next.rung).toBeNull();
            state = next.state;
          } else if (op.kind === 'reply') {
            state = receiveRung(state, op.rung, `text ${op.rung}`);
          } else if (op.kind === 'fail') {
            state = failRung(state, op.rung, 'failed');
            // A failure never removes an earlier revealed rung.
            expect(state.revealed.map((h) => h.rung)).toEqual(before);
          } else if (op.kind === 'hydrate') {
            state = hydrate(
              state,
              Array.from({ length: op.upTo }, (_, i) => ({
                rung: i + 1,
                text: `h${i + 1}`
              }))
            );
          } else {
            state = markComplete(state);
            completed = true;
          }
          const rungs = state.revealed.map((h) => h.rung);
          expect(rungs).toEqual([...new Set(rungs)].sort((a, b) => a - b));
          // Pending is a single rung or null.
          expect(
            state.pending === null || Number.isInteger(state.pending)
          ).toBe(true);
        }
      }),
      { numRuns: 100 }
    );
  });
});
