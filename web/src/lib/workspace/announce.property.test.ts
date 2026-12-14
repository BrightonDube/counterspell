// Feature: workspace-v3, Property 19: announcements change only with run state
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { announcement, type AnnouncementInput } from './announce';

const inputArb = fc.record({
  phase: fc.constantFrom(
    'idle',
    'starting',
    'streaming',
    'loading',
    'finished',
    'failed'
  ),
  stage: fc.constantFrom(
    undefined,
    'queued',
    'preparing',
    'running',
    'judging'
  ),
  attempt: fc.integer({ min: 1, max: 5 }),
  terminal: fc.constant(undefined),
  ghostFound: fc.boolean(),
  failure: fc.constantFrom(null, 'The run could not be sent.')
}) as fc.Arbitrary<AnnouncementInput>;

describe('Property 19: announcements change only with run state', () => {
  it('returns the same text for snapshots that agree on the announced fields', () => {
    fc.assert(
      fc.property(
        inputArb,
        fc.integer({ min: 0, max: 500 }),
        (input, tests) => {
          // Extra fields that the announcement does not read, such as a test count, must not change the text.
          const withExtras = {
            ...input,
            testsPassed: tests,
            frame: tests % 7
          } as AnnouncementInput;
          expect(announcement(withExtras)).toBe(announcement(input));
        }
      ),
      { numRuns: 100 }
    );
  });
});
