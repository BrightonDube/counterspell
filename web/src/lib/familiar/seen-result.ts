// dashboard-grimoire-v3 T26: decides whether the dashboard Familiar reacts to a new result (Requirements 9.4 to
// 9.7). `decideReaction` is pure. `localStorageMarkerStore` is the thin browser adapter, and it never throws.
// workspace-v3 T30 adds `decideLiveReaction` and `reactionKind` for the workspace Familiar.

import type { Mood } from './types';

export interface SeenDecision {
  /** True when the Familiar should play its one reaction for a genuinely new result. */
  react: boolean;
  /** The marker to store from now on. */
  nextMarker: string | null;
}

/**
 * Pure. `marker` is the stored id of the last result the visitor saw, or null. `latestId` is the id of the
 * newest result, or null when there is none. A first visit stores the id without reacting.
 */
export function decideReaction(
  marker: string | null,
  latestId: string | null
): SeenDecision {
  if (latestId === null) return { react: false, nextMarker: marker };
  if (marker === null) return { react: false, nextMarker: latestId };
  if (marker === latestId) return { react: false, nextMarker: marker };
  return { react: true, nextMarker: latestId };
}

export interface MarkerStore {
  /** Returns the stored marker for this user, or null when none is stored or storage is unavailable. */
  read(userKey: string | null): string | null;
  /** Stores the marker for this user. Does nothing when the user key or storage is missing. */
  write(userKey: string | null, id: string): void;
}

/** The storage key for one user's marker. */
export const markerKey = (userKey: string): string =>
  `counterspell:familiar-seen:${userKey}`;

/**
 * A marker store backed by `localStorage`. Every call is wrapped in try/catch, so a full, blocked or missing
 * store yields null and no reaction, instead of breaking the dashboard.
 */
export function localStorageMarkerStore(
  storage: Storage | undefined
): MarkerStore {
  return {
    read(userKey) {
      if (userKey === null || storage === undefined) return null;
      try {
        return storage.getItem(markerKey(userKey));
      } catch {
        return null;
      }
    },
    write(userKey, id) {
      if (userKey === null || storage === undefined) return;
      try {
        storage.setItem(markerKey(userKey), id);
      } catch {
        // A full or blocked store only means the next visit may react again. The page keeps working.
      }
    }
  };
}

/** A run result as this page saw it. `live` is true only when this page watched the run reach its end. */
export interface LiveResult {
  runId: string;
  live: boolean;
}

/**
 * Pure. Reacts only when the result arrived live on this page and its run id differs from the stored marker.
 * A replayed or history result never reacts, and the marker moves to the new run id only when a reaction is due.
 */
export function decideLiveReaction(
  marker: string | null,
  result: LiveResult | null
): SeenDecision {
  if (result === null || !result.live)
    return { react: false, nextMarker: marker };
  if (result.runId === marker) return { react: false, nextMarker: marker };
  return { react: true, nextMarker: result.runId };
}

/** The one reaction the Familiar plays for a live result. */
export type ReactionKind = 'crack_burst' | 'laugh_burst' | 'pulse' | 'glower';

/**
 * Pure. A failed run with a measured mood 1 cracks. A failed run with no measured mood glowers, because the
 * neutral body has no mood to crack. An accepted run with mood 5 laughs. Every other result pulses.
 */
export function reactionKind(i: {
  verdict: string | null;
  mood: Mood | null;
  errored: boolean;
}): ReactionKind {
  const failed = i.errored || (i.verdict !== null && i.verdict !== 'accepted');
  if (failed) {
    if (i.mood === 1) return 'crack_burst';
    if (i.mood === null) return 'glower';
    return 'pulse';
  }
  if (i.mood === 5) return 'laugh_burst';
  return 'pulse';
}
