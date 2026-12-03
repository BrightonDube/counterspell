// Property 14 for the candle ledger keyboard model (dashboard-grimoire-v3 T37, requirement 12.8).
// Each run generates 100 grids with a length that is a multiple of seven and a random selectable mask.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { nextCell, type LedgerKey } from './ledger-nav';

const KEYS: LedgerKey[] = [
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End'
];

const gridArb = fc
  .integer({ min: 1, max: 12 })
  .chain((weeks) =>
    fc.tuple(
      fc.constant(weeks * 7),
      fc.array(fc.boolean(), { minLength: weeks * 7, maxLength: weeks * 7 })
    )
  )
  .filter(([, mask]) => mask.some(Boolean));

describe('nextCell property', () => {
  // Feature: dashboard-grimoire-v3, Property 14: focus moves to a selectable cell in the grid, or stays where it is
  it('always lands on a selectable cell inside the grid, or keeps the current index', () => {
    fc.assert(
      fc.property(
        gridArb,
        fc.integer({ min: 0, max: 1000 }),
        fc.constantFrom(...KEYS),
        ([, mask], raw, key) => {
          const start = raw % mask.length;
          const startSelectable = mask[start] ?? false;
          const result = nextCell(start, key, mask);
          expect(result).toBeGreaterThanOrEqual(0);
          expect(result).toBeLessThan(mask.length);
          if (result !== start) {
            expect(mask[result]).toBe(true);
          } else {
            expect(typeof startSelectable).toBe('boolean');
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
