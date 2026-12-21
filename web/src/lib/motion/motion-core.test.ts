// Examples for the pure motion gate (dashboard-grimoire-v3 T15, requirements 7.1, 7.4, 7.5, 7.6, 23.2).
// No DOM is used. Each test names the break it catches.
import { describe, expect, it } from 'vitest';
import { loopsRunning, reactionAllowed } from './motion-core';

describe('loopsRunning', () => {
  // Breaks if a decorative loop runs for a learner who asked for reduced motion (requirement 7.1).
  it('is false under reduced motion even when the page is visible and the stage is on screen', () => {
    expect(
      loopsRunning({
        reducedMotion: true,
        documentHidden: false,
        onScreen: true
      })
    ).toBe(false);
  });

  // Breaks if loops keep burning CPU and battery while the tab is in the background (requirement 7.5).
  it('is false while the document is hidden', () => {
    expect(
      loopsRunning({
        reducedMotion: false,
        documentHidden: true,
        onScreen: true
      })
    ).toBe(false);
  });

  // Breaks if loops keep running for art scrolled out of view (requirement 7.4).
  it('is false when the stage is off screen', () => {
    expect(
      loopsRunning({
        reducedMotion: false,
        documentHidden: false,
        onScreen: false
      })
    ).toBe(false);
  });

  // Breaks if the gate is so strict that the loops never run for a normal visitor.
  it('is true only when motion is allowed, the document is visible and the stage is on screen', () => {
    expect(
      loopsRunning({
        reducedMotion: false,
        documentHidden: false,
        onScreen: true
      })
    ).toBe(true);
  });
});

describe('reactionAllowed', () => {
  // Breaks if a Familiar reaction plays under reduced motion (requirement 7.1).
  it('is false under reduced motion', () => {
    expect(
      reactionAllowed({
        reducedMotion: true,
        documentHidden: false,
        onScreen: true
      })
    ).toBe(false);
  });

  // Breaks if a reaction is blocked when motion is allowed, so a real verdict never gets its one reaction.
  it('is true when motion is not reduced', () => {
    expect(
      reactionAllowed({
        reducedMotion: false,
        documentHidden: false,
        onScreen: true
      })
    ).toBe(true);
  });
});
