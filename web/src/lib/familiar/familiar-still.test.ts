import { describe, expect, it } from 'vitest';
import { applyEvent, initialRunState } from '../runs/reducer';
import type { RunEventEnvelope } from '../runs/types';
import { familiarStill } from './familiar-still';

describe('familiarStill', () => {
  it('shows the neutral body when no familiar event exists', () => {
    expect(familiarStill(undefined)).toEqual({
      kind: 'neutral',
      src: '/art/familiar/jack-o-lantern-orange-192.webp',
      alt: ''
    });
    expect(familiarStill(initialRunState('r'))).toMatchObject({
      kind: 'neutral'
    });
  });

  it('shows the mood still with its srcset after a familiar event', () => {
    const state = applyEvent(initialRunState('r'), {
      runId: 'r',
      seq: 1,
      attempt: 1,
      payload: {
        kind: 'familiar',
        familiar: { mood: 5, reason: 'x', layer: 'measured' }
      }
    } as unknown as RunEventEnvelope);
    expect(familiarStill(state)).toEqual({
      kind: 'mood',
      mood: 5,
      src: '/art/familiar/moods/familiar-5-laughing-256.webp',
      srcset:
        '/art/familiar/moods/familiar-5-laughing-256.webp 256w, /art/familiar/moods/familiar-5-laughing-512.webp 512w'
    });
  });

  it('returns to neutral after restarted', () => {
    const withMood = applyEvent(initialRunState('r'), {
      runId: 'r',
      seq: 1,
      attempt: 1,
      payload: {
        kind: 'familiar',
        familiar: { mood: 2, reason: 'x', layer: 'measured' }
      }
    } as unknown as RunEventEnvelope);
    const restarted = applyEvent(withMood, {
      runId: 'r',
      seq: 2,
      attempt: 2,
      payload: { kind: 'restarted' }
    } as unknown as RunEventEnvelope);
    expect(familiarStill(restarted).kind).toBe('neutral');
  });
});
