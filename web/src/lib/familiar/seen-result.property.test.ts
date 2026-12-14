// Property 4 for the Familiar reaction (dashboard-grimoire-v3 T27, requirements 9.4, 9.5, 9.6, 9.7). Each run
// generates 200 load sequences. The oracle is computed from the rule in the requirement, not from the code under test.
import fc from 'fast-check';
import { decideLiveReaction } from './seen-result';
import { describe, expect, it } from 'vitest';
import { decideReaction, localStorageMarkerStore } from './seen-result';

/** A `Storage` backed by a Map, so the property runs without a browser. */
function mapStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: () => null,
    removeItem: (key: string) => {
      values.delete(key);
    },
    setItem: (key: string, value: string) => {
      values.set(key, value);
    }
  } as Storage;
}

// A small id alphabet, so repeated ids and "no result" loads occur often.
const loadArb = fc.option(fc.constantFrom('run-a', 'run-b', 'run-c'), {
  nil: null
});
const loadsArb = fc.array(loadArb, { maxLength: 30 });

describe('Familiar reaction (Property 4)', () => {
  // Breaks if the Familiar reacts a wrong number of times, for example on a first visit or on a repeated id.
  it('reacts once per genuinely new id, never on the first id ever seen', () => {
    fc.assert(
      fc.property(loadsArb, (loads) => {
        const store = localStorageMarkerStore(mapStorage());
        let expectedReactions = 0;
        let oracleMarker: string | null = null;
        let actualReactions = 0;

        for (const id of loads) {
          if (id !== null && oracleMarker !== null && id !== oracleMarker)
            expectedReactions += 1;
          if (id !== null) oracleMarker = id;

          const decision = decideReaction(store.read('user-1'), id);
          if (decision.react) actualReactions += 1;
          if (decision.nextMarker !== null)
            store.write('user-1', decision.nextMarker);
        }

        expect(actualReactions).toBe(expectedReactions);
      }),
      { numRuns: 200 }
    );
  });

  // Breaks if the stored marker lags behind the newest result, so a later visit reacts to an old id again.
  it('keeps the marker equal to the newest non-null id after every load', () => {
    fc.assert(
      fc.property(loadsArb, (loads) => {
        const store = localStorageMarkerStore(mapStorage());
        let newest: string | null = null;

        for (const id of loads) {
          if (id !== null) newest = id;
          const decision = decideReaction(store.read('user-1'), id);
          if (decision.nextMarker !== null)
            store.write('user-1', decision.nextMarker);
          expect(store.read('user-1')).toBe(newest);
        }
      }),
      { numRuns: 200 }
    );
  });
});

// Feature: workspace-v3, Property 16: one reaction per live result, none for replays
describe('Property 16: one reaction per live result, none for replays', () => {
  it('reacts only to a live result whose run id differs from the marker, and the marker then holds it', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            runId: fc.constantFrom('a', 'b', 'c'),
            live: fc.boolean()
          }),
          { maxLength: 12 }
        ),
        fc.constantFrom(null, 'a', 'b'),
        (results, start) => {
          let marker: string | null = start;
          for (const result of results) {
            const before = marker;
            const decision = decideLiveReaction(marker, result);
            if (decision.react) {
              expect(result.live).toBe(true);
              expect(result.runId).not.toBe(before);
            }
            if (!result.live) expect(decision.react).toBe(false);
            marker = decision.nextMarker;
          }
          // Replaying the same live result again never reacts twice.
          if (results.length > 0) {
            const last = results[results.length - 1];
            const again = decideLiveReaction(marker, last);
            if (last.live) expect(again.react).toBe(false);
          }
        }
      ),
      { numRuns: 200 }
    );
  });
});
