// The Familiar still for the rail. It reads only the run stream, so typing, timers and speech bubbles can never
// change which picture is shown. The mood still appears only after a measured `familiar` event.
import type { RunStreamState } from '../runs/reducer';
import { MOOD_NAMES, type Mood } from './types';

export type FamiliarStill =
  | { kind: 'neutral'; src: string; alt: '' }
  | { kind: 'mood'; mood: Mood; src: string; srcset: string };

const NEUTRAL_SRC = '/art/familiar/jack-o-lantern-orange-192.webp';

/** Returns the neutral body until a measured mood arrives on the stream, then that mood's still. */
export function familiarStill(
  stream: RunStreamState | undefined
): FamiliarStill {
  const familiar = stream?.familiar;
  if (familiar === undefined) {
    return { kind: 'neutral', src: NEUTRAL_SRC, alt: '' };
  }
  const name = MOOD_NAMES[familiar.mood];
  const base = `/art/familiar/moods/familiar-${familiar.mood}-${name}`;
  return {
    kind: 'mood',
    mood: familiar.mood,
    src: `${base}-256.webp`,
    srcset: `${base}-256.webp 256w, ${base}-512.webp 512w`
  };
}
