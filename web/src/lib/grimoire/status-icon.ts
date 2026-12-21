// dashboard-grimoire-v3 T53: maps a learner's progress on a problem to its candle icon and accessible name
// (Requirements 16.1, 16.2, 16.3, 16.4). Pure, so the names can be tested without rendering.
import type { SolveStatus } from '../catalogue/types';

export type CandleKind = 'unattempted' | 'attempted' | 'solved';

export interface StatusIcon {
  kind: CandleKind;
  label: string;
}

/** `null` is an anonymous caller. It gets the unlit candle and a sign-in label, never a lock. */
export function statusIcon(status: SolveStatus | null): StatusIcon {
  if (status === null)
    return { kind: 'unattempted', label: 'Sign in to track progress' };
  if (status === 'solved') return { kind: 'solved', label: 'Solved' };
  if (status === 'attempted') return { kind: 'attempted', label: 'Attempted' };
  return { kind: 'unattempted', label: 'Not attempted' };
}
