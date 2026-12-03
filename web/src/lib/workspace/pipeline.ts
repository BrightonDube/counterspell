// The four-step run pipeline (Queued, Preparing, Running tests, Judging). It is a pure model over the
// real run state: it never invents progress. Every step changes only after a real run event was applied,
// or after the session reports a failed start or a reconnect.
import type { RunMode } from '../runs/api';
import {
  type RunStage,
  type RunStreamState,
  type TerminalPayload
} from '../runs/reducer';
import { runOutcomeLabel } from './test-rows';
import type { RunView } from '../runs/types';
import type { SessionPhase } from './run-session';

export type StepId = 'queued' | 'preparing' | 'running' | 'judging';
export type StepState = 'inactive' | 'active' | 'complete' | 'stopped';

export interface PipelineStep {
  id: StepId;
  label: string;
  state: StepState;
  srLabel: string;
}

export interface PipelineModel {
  steps: readonly [PipelineStep, PipelineStep, PipelineStep, PipelineStep];
  /** Plain-text line under the steps, or null when the steps say enough. */
  line: string | null;
  /** Run duration such as "2.3 s", shown only for a finished Run_View. */
  duration: string | null;
}

export interface PipelineInput {
  phase: SessionPhase;
  mode: RunMode | undefined;
  stream: RunStreamState | undefined;
  view: RunView | undefined;
  sampleCount: number;
  reconnecting: boolean;
}

const STEP_ORDER: readonly StepId[] = [
  'queued',
  'preparing',
  'running',
  'judging'
];
const STEP_LABEL: Record<StepId, string> = {
  queued: 'Queued',
  preparing: 'Preparing',
  running: 'Running tests',
  judging: 'Judging'
};
const STEP_SR: Record<StepId, string> = {
  queued: 'Queued, waiting for a judge',
  preparing: 'Preparing, in progress',
  running: 'Running tests, in progress',
  judging: 'Judging, in progress'
};

/** Formats the run duration from two ISO timestamps, or returns null when the values cannot be shown. */
export function formatDuration(
  startedAt: string | undefined,
  finishedAt: string | undefined
): string | null {
  if (startedAt === undefined || finishedAt === undefined) return null;
  const start = Date.parse(startedAt);
  const finish = Date.parse(finishedAt);
  if (Number.isNaN(start) || Number.isNaN(finish)) return null;
  const diff = finish - start;
  if (diff < 0) return null;
  if (diff < 100) return '< 0.1 s';
  return `${(Math.round(diff / 100) / 10).toFixed(1)} s`;
}

/** The running-tests label. Run shows the sample total; Submit shows only the count of reported rows. */
export function runningLabel(
  testCount: number,
  mode: RunMode | undefined,
  sampleCount: number
): string {
  if (testCount === 0) return 'Running tests';
  if (mode === 'run') return `Running tests (${testCount} of ${sampleCount})`;
  return `Running tests (${testCount} done)`;
}

function stepsFor(
  activeIndex: number | null,
  stoppedIndex: number | null,
  completeUpTo: number,
  labelOverride?: string
): [PipelineStep, PipelineStep, PipelineStep, PipelineStep] {
  return STEP_ORDER.map((id, index): PipelineStep => {
    let state: StepState = 'inactive';
    if (stoppedIndex === index) state = 'stopped';
    else if (activeIndex === index) state = 'active';
    else if (index < completeUpTo) state = 'complete';
    const label =
      id === 'running' && labelOverride !== undefined && state === 'active'
        ? labelOverride
        : STEP_LABEL[id];
    return { id, label, state, srLabel: STEP_SR[id] };
  }) as [PipelineStep, PipelineStep, PipelineStep, PipelineStep];
}

function stageIndex(stage: RunStage | undefined): number {
  return stage === undefined ? 0 : STEP_ORDER.indexOf(stage);
}

/** Builds the pipeline from the session phase, the mode and the applied run state. */
export function pipelineModel(i: PipelineInput): PipelineModel {
  const duration =
    i.phase === 'finished' && i.view !== undefined
      ? formatDuration(i.view.startedAt, i.view.finishedAt)
      : null;
  const terminal: TerminalPayload | undefined = i.stream?.terminal;

  if (i.phase === 'starting') {
    return {
      steps: stepsFor(null, null, 0),
      line: 'Starting the run…',
      duration: null
    };
  }

  if (terminal?.kind === 'done') {
    return { steps: stepsFor(null, null, 4), line: null, duration };
  }
  if (terminal?.kind === 'error') {
    const stop = stageIndex(i.stream?.stage);
    return {
      steps: stepsFor(null, stop, stop),
      line: runOutcomeLabel(terminal),
      duration
    };
  }
  if (i.phase === 'failed' && i.stream === undefined) {
    return {
      steps: stepsFor(null, 0, 0),
      line: 'The run could not be started.',
      duration: null
    };
  }
  if (i.phase === 'idle' && i.stream === undefined) {
    return {
      steps: stepsFor(null, null, 0),
      line: 'No run yet',
      duration: null
    };
  }

  const stream = i.stream;
  const stage = stageIndex(stream?.stage);
  const attempt = stream?.attempt ?? 1;
  const reconnect = i.reconnecting ? 'Reconnecting to live results…' : null;
  // A stream that has not yet reached Preparing is still waiting in Queued. A restart returns here too.
  if (stream === undefined || stage === 0) {
    const line =
      reconnect ?? (attempt > 1 ? `Restarted (attempt ${attempt})` : null);
    return { steps: stepsFor(0, null, 0), line, duration };
  }
  const labelOverride =
    stage === 2 && stream
      ? runningLabel(stream.tests.length, i.mode, i.sampleCount)
      : undefined;
  return {
    steps: stepsFor(stage, null, stage, labelOverride),
    line: reconnect,
    duration
  };
}
