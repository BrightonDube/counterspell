import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { loopsRunning, reactionAllowed } from './motion.js';

const flags = fc.record({
  reducedMotion: fc.boolean(),
  documentHidden: fc.boolean(),
  onScreen: fc.boolean()
});

describe('motion seam (spec-1 gate)', () => {
  // Feature: chess-bot-v3, Property 17: The local motion adapter gates like spec 1
  it('runs loops only when motion is allowed, the tab is visible and the element is on screen', () => {
    fc.assert(
      fc.property(flags, (inputs) => {
        const expected =
          !inputs.reducedMotion && !inputs.documentHidden && inputs.onScreen;
        expect(loopsRunning(inputs)).toBe(expected);
      }),
      { numRuns: 100 }
    );
  });

  it('allows reactions only when motion is not reduced', () => {
    fc.assert(
      fc.property(flags, (inputs) => {
        expect(reactionAllowed(inputs)).toBe(!inputs.reducedMotion);
      }),
      { numRuns: 100 }
    );
  });

  it('stops loops for a hidden tab and for an element off screen', () => {
    expect(
      loopsRunning({
        reducedMotion: false,
        documentHidden: true,
        onScreen: true
      })
    ).toBe(false);
    expect(
      loopsRunning({
        reducedMotion: false,
        documentHidden: false,
        onScreen: false
      })
    ).toBe(false);
  });
});
