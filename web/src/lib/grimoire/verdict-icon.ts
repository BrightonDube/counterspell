// Verdict icon model: the accessible name and the shape for each run state. Shapes differ, so no state
// relies on colour alone (Requirement 4.6, 27.5). The icon never decides the state; the caller passes it in.

export type VerdictKind =
  'pass' | 'fail' | 'running' | 'queued' | 'ghost' | 'stopped';
export type VerdictShape =
  'check' | 'cross' | 'dot-ring' | 'ring' | 'wraith' | 'square';

export interface VerdictIconModel {
  shape: VerdictShape;
  /** The accessible name, used when the label is not shown as visible text next to the icon. */
  name: string;
}

const MODELS: Record<VerdictKind, VerdictIconModel> = {
  pass: { shape: 'check', name: 'Passed' },
  fail: { shape: 'cross', name: 'Failed' },
  running: { shape: 'dot-ring', name: 'Running' },
  queued: { shape: 'ring', name: 'Queued' },
  ghost: { shape: 'wraith', name: 'Ghost found' },
  stopped: { shape: 'square', name: 'Stopped' }
};

/** Returns the shape and accessible name for a run state. */
export function verdictIcon(kind: VerdictKind): VerdictIconModel {
  return MODELS[kind];
}
