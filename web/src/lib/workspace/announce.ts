// The text for the one polite live region. It changes only with run state: phase, pipeline stage, attempt,
// the terminal outcome, the ghost and the failure text. It never speaks test counts or animation frames.
import type { RunStage, TerminalPayload } from '../runs/reducer';
import type { SessionPhase } from './run-session';
import { outcomeModel } from './outcome';

export interface AnnouncementInput {
  phase: SessionPhase;
  stage: RunStage | undefined;
  attempt: number;
  terminal: TerminalPayload | undefined;
  ghostFound: boolean;
  failure: string | null;
}

const STAGE_TEXT: Record<RunStage, string> = {
  queued: 'Queued.',
  preparing: 'Preparing.',
  running: 'Running tests.',
  judging: 'Judging.'
};

/** Returns the sentence a screen reader should hear for this state, or an empty string when nothing is new. */
export function announcement(i: AnnouncementInput): string {
  if (i.failure !== null && i.failure !== '') return i.failure;
  if (i.terminal !== undefined) {
    return `Finished: ${outcomeModel(i.terminal, []).heading}.`;
  }
  if (i.ghostFound) return 'Counterexample found.';
  if (i.attempt > 1) return `Restarted, attempt ${i.attempt}.`;
  if (i.phase === 'starting') return 'Run started.';
  if (i.phase === 'streaming') return STAGE_TEXT[i.stage ?? 'queued'];
  return '';
}
