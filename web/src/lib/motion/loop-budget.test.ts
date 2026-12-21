import { describe, expect, it } from 'vitest';
import { activeLoops, LOOP_BUDGET, type LoopInputs } from './loop-budget';

const running: LoopInputs['motion'] = {
  reducedMotion: false,
  documentHidden: false,
  onScreen: true
};

function inputs(patch: Partial<LoopInputs> = {}): LoopInputs {
  return {
    motion: running,
    muted: false,
    ghostSearching: false,
    railVisible: true,
    bandVisible: true,
    ...patch
  };
}

describe('activeLoops', () => {
  it('runs the rail, the bob and the band when everything is visible and allowed', () => {
    expect(activeLoops(inputs())).toEqual([
      'rail-scene',
      'familiar-bob',
      'band-fog'
    ]);
  });

  it('adds the wraith only while the ghost search is active', () => {
    expect(activeLoops(inputs({ ghostSearching: true }))).toContain('wraith');
    expect(activeLoops(inputs())).not.toContain('wraith');
  });

  it('stops the bob when the Familiar is muted', () => {
    expect(activeLoops(inputs({ muted: true }))).not.toContain('familiar-bob');
  });

  it('returns an empty list under reduced motion', () => {
    expect(
      activeLoops(inputs({ motion: { ...running, reducedMotion: true } }))
    ).toEqual([]);
  });

  it('returns an empty list when the tab is hidden or the element is off screen', () => {
    expect(
      activeLoops(inputs({ motion: { ...running, documentHidden: true } }))
    ).toEqual([]);
    expect(
      activeLoops(inputs({ motion: { ...running, onScreen: false } }))
    ).toEqual([]);
  });

  it('declares one scene and three other loops', () => {
    expect(LOOP_BUDGET).toEqual({ scenes: 1, others: 3 });
  });
});
