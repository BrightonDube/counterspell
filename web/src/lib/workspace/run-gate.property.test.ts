// Feature: workspace-v3, Property 9: runGate is enabled only when every condition passes
// Feature: workspace-v3, Property 10: offeredLanguages keeps API order and enabled ids, once each
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { LanguageSummary } from '../api/types';
import { offeredLanguages, runGate, type RunGateInput } from './run-gate';

const gateArb: fc.Arbitrary<RunGateInput> = fc.record({
  languagesOffered: fc.nat({ max: 3 }),
  editorState: fc.constantFrom(
    'loading' as const,
    'ready' as const,
    'failed' as const
  ),
  inProgress: fc.boolean(),
  sourceBytes: fc.nat({ max: 100 }),
  maxSourceBytes: fc.nat({ max: 100 }),
  retryAt: fc.option(fc.nat({ max: 200 }), { nil: null }),
  now: fc.nat({ max: 200 })
});

describe('Property 9: runGate', () => {
  it('is enabled iff every condition passes, and the size reason shows both counts', () => {
    fc.assert(
      fc.property(gateArb, (i) => {
        const gate = runGate(i);
        const allPass =
          i.languagesOffered > 0 &&
          i.editorState === 'ready' &&
          !i.inProgress &&
          i.sourceBytes <= i.maxSourceBytes &&
          (i.retryAt === null || i.now >= i.retryAt);
        expect(gate.enabled).toBe(allPass);
        if (!allPass) expect(gate.reason).not.toBeNull();
        if (gate.reason !== null && gate.reason.startsWith('Your code is')) {
          expect(gate.reason).toContain(`${i.sourceBytes} bytes`);
          expect(gate.reason).toContain(`${i.maxSourceBytes} bytes`);
        }
      }),
      { numRuns: 100 }
    );
  });
});

describe('Property 10: offeredLanguages', () => {
  it('returns exactly the API entries whose id is enabled, in API order, each once', () => {
    const ids = ['python', 'javascript', 'java', 'cpp'];
    const apiArb = fc.subarray(ids).map((list) =>
      list.map((id): LanguageSummary => ({
        id,
        displayName: id,
        maxSourceBytes: 65536
      }))
    );
    fc.assert(
      fc.property(
        apiArb,
        fc.subarray(ids),
        fc.subarray(ids),
        (api, enabled, extra) => {
          const result = offeredLanguages(api, [...enabled, ...extra]);
          const expected = api.filter((l) =>
            [...enabled, ...extra].includes(l.id)
          );
          expect(result.map((l) => l.id)).toEqual(expected.map((l) => l.id));
        }
      ),
      { numRuns: 100 }
    );
  });
});
