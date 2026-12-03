// Feature: workspace-v3, Property 20: malformed run data never reaches the view
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ContractError } from '../contract';
import { parseGhost } from '../ghost/types';
import { parseSubmissionHistory } from '../submissions/types';
import { parseEventEnvelope } from '../runs/types';

const nonObjectArb = fc.oneof(
  fc.integer(),
  fc.string(),
  fc.boolean(),
  fc.constant(null),
  fc.constant(undefined)
);

describe('Property 20: malformed run data never reaches the view', () => {
  it('refuses an event envelope with an out-of-range sequence number', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.integer({ min: -1000, max: 0 }),
          fc
            .double({ min: 1.5, max: 1e6, noNaN: true })
            .filter((n) => !Number.isInteger(n))
        ),
        (seq) => {
          const raw = JSON.stringify({
            seq,
            attempt: 1,
            payload: { kind: 'compiling' }
          });
          expect(() => parseEventEnvelope('compiling', raw)).toThrow(
            ContractError
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  it('refuses an event whose data is not JSON', () => {
    fc.assert(
      fc.property(
        fc.string().filter((s) => {
          try {
            JSON.parse(s);
            return false;
          } catch {
            return true;
          }
        }),
        (raw) => {
          expect(() => parseEventEnvelope('compiling', raw)).toThrow(
            ContractError
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  it('refuses a ghost payload that is not an object', () => {
    fc.assert(
      fc.property(nonObjectArb, (raw) => {
        expect(() => parseGhost(raw)).toThrow(ContractError);
      }),
      { numRuns: 100 }
    );
  });

  it('refuses a submissions body that is not an object', () => {
    fc.assert(
      fc.property(nonObjectArb, (raw) => {
        expect(() => parseSubmissionHistory(raw)).toThrow(ContractError);
      }),
      { numRuns: 100 }
    );
  });
});
