// Feature: workspace-v3, Property 7: dedupeStatement keeps other blocks in order
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { dedupeStatement } from './spell-view';
import type { StatementBlock } from './statement';

const TITLES = ['Constraints', 'Examples', 'Example', 'Notes', 'Hint', 'Approach'];

const blockArb: fc.Arbitrary<StatementBlock> = fc.oneof(
  fc.record({ level: fc.constantFrom(2 as const, 3 as const, 4 as const), title: fc.constantFrom(...TITLES) }).map(
    ({ level, title }): StatementBlock => ({ kind: 'heading', level, segments: [{ code: false, text: title }] })
  ),
  fc.string({ maxLength: 8 }).map((text): StatementBlock => ({ kind: 'paragraph', segments: [{ code: false, text }] }))
);

describe('Property 7: dedupeStatement', () => {
  it('keeps the non-removed blocks in order, and returns the input when no flag is set', () => {
    fc.assert(
      fc.property(fc.array(blockArb, { maxLength: 12 }), fc.boolean(), fc.boolean(), (blocks, hasConstraints, hasSamples) => {
        const out = dedupeStatement(blocks, { hasConstraints, hasSamples });
        // Every output block appears in the input, in the same relative order.
        let cursor = 0;
        for (const block of out) {
          while (cursor < blocks.length && blocks[cursor] !== block) cursor++;
          expect(cursor).toBeLessThan(blocks.length);
          cursor++;
        }
        if (!hasConstraints && !hasSamples) expect(out).toEqual(blocks);
      }),
      { numRuns: 100 }
    );
  });
});
