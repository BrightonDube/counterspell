// Feature: workspace-v3, Property 4: formatDuration matches the two timestamps or returns null
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { formatDuration } from './pipeline';

describe('Property 4: formatDuration', () => {
  it('returns null for reversed or unparsable input, and otherwise the rounded seconds', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10_000_000 }),
        fc.integer({ min: 0, max: 10_000_000 }),
        (a, b) => {
          const start = new Date(1_700_000_000_000 + a).toISOString();
          const finish = new Date(1_700_000_000_000 + b).toISOString();
          const shown = formatDuration(start, finish);
          const diff = b - a;
          if (diff < 0) {
            expect(shown).toBeNull();
          } else if (diff < 100) {
            expect(shown).toBe('< 0.1 s');
          } else {
            expect(shown).toMatch(/^\d+\.\d s$/);
            const value = Number.parseFloat((shown ?? '').replace(' s', ''));
            expect(value).toBeCloseTo(Math.round(diff / 100) / 10, 5);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
  it('returns null for any missing or unparsable timestamp', () => {
    fc.assert(
      fc.property(fc.string(), (junk) => {
        fc.pre(Number.isNaN(Date.parse(junk)));
        expect(formatDuration(junk, '2026-12-02T10:00:00.000Z')).toBeNull();
      }),
      { numRuns: 100 }
    );
  });
});
