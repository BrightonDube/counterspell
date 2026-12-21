// The decorative loop budget for the workspace (Requirement 25.1, 25.3, 25.4, 22.4). It sits beside the spec-1
// motion core and reuses `loopsRunning`, so reduced motion, a hidden tab and an off-screen element stop every loop.
import { loopsRunning, type MotionInputs } from './motion-core';

export interface LoopInputs {
  motion: MotionInputs;
  /** True when the learner muted the Familiar. The idle bob stops. */
  muted: boolean;
  /** True while the Ghost Engine card is searching. Only then does the wraith float. */
  ghostSearching: boolean;
  /** True when the rail scene is on the page. */
  railVisible: boolean;
  /** True when the problem-pane art band is on the page. */
  bandVisible: boolean;
}

export type LoopGroup = 'rail-scene' | 'familiar-bob' | 'wraith' | 'band-fog';

/** At most one scene group and three other groups may loop at once. */
export const LOOP_BUDGET = { scenes: 1, others: 3 } as const;

/** Returns the decorative loops that may run now. The list is empty when loops are not running. */
export function activeLoops(i: LoopInputs): LoopGroup[] {
  if (!loopsRunning(i.motion)) return [];
  const groups: LoopGroup[] = [];
  if (i.railVisible) groups.push('rail-scene');
  if (!i.muted) groups.push('familiar-bob');
  if (i.ghostSearching) groups.push('wraith');
  if (i.bandVisible) groups.push('band-fog');
  return groups;
}
