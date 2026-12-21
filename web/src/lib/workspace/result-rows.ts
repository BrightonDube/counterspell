// Model for the Test results tab. Rows come only from real `test` events, from the finished Run_View,
// or from the previous finished run. Queued sample rows are placeholders for a Run only; they carry no
// result. Output text reuses `rowView`, so sample detail is truncated in one place.
import type { RunMode } from '../runs/api';
import type { RunStreamState } from '../runs/reducer';
import type { PublicTest, RunView } from '../runs/types';
import type { SessionPhase } from './run-session';
import { OUTPUT_DISPLAY_CHARS, rowView } from './test-rows';

export type RowState = 'reported' | 'running' | 'queued';
export type VerdictKind = 'pass' | 'fail' | 'running' | 'queued';

export interface SampleDetail {
  input: string;
  expected: string;
  got: string;
  stderr: string | null;
  truncated: boolean;
}

export interface ResultRow {
  ordinal: number;
  state: RowState;
  verdict: VerdictKind | null;
  label: string;
  time: string | null;
  sample: SampleDetail | null;
}

export interface ResultRowsModel {
  kind: 'empty' | 'live' | 'previous' | 'final';
  rows: ResultRow[];
  summary: string | null;
  previousLabel: string | null;
}

/** One sample from the problem, as the page has it. Values are shown as JSON text. */
export interface SampleInput {
  input: unknown;
  expected: unknown;
}

export interface RowsInput {
  phase: SessionPhase;
  mode: RunMode | undefined;
  stream: RunStreamState | undefined;
  view: RunView | undefined;
  previous: RunView | undefined;
  samples: readonly SampleInput[];
}

export const EMPTY_TEXT =
  'No run yet. Run samples or submit to see results here.';

/** A row for a test the server reported. Hidden rows carry no sample detail. */
export function reportedRow(test: PublicTest): ResultRow {
  const view = rowView(test);
  let sample: SampleDetail | null = null;
  if (test.sample) {
    const truncated =
      test.input.length > OUTPUT_DISPLAY_CHARS ||
      test.expected.length > OUTPUT_DISPLAY_CHARS ||
      test.got.length > OUTPUT_DISPLAY_CHARS;
    sample = {
      input: view.kind === 'sample' ? view.input : '',
      expected: view.kind === 'sample' ? view.expected : '',
      got: view.kind === 'sample' ? view.got : '',
      stderr: test.stderr ?? null,
      truncated
    };
  }
  return {
    ordinal: test.ordinal,
    state: 'reported',
    verdict: test.verdict === 'pass' ? 'pass' : 'fail',
    label: view.label,
    time: view.timeLabel,
    sample
  };
}

function placeholder(ordinal: number, state: 'running' | 'queued'): ResultRow {
  return {
    ordinal,
    state,
    verdict: state === 'running' ? 'running' : 'queued',
    label: state === 'running' ? 'Running' : 'Queued',
    time: null,
    sample: null
  };
}

function summaryOf(
  view: RunView | undefined,
  stream: RunStreamState | undefined
): string | null {
  const terminal = stream?.terminal;
  if (terminal?.kind === 'done')
    return `${terminal.passed} of ${terminal.total} passed`;
  if (view?.passed !== undefined && view.total !== undefined)
    return `${view.passed} of ${view.total} passed`;
  return null;
}

/** Builds the rows the Test results tab shows. */
export function resultRows(i: RowsInput): ResultRowsModel {
  const finished =
    i.stream?.terminal !== undefined ||
    (i.phase === 'finished' && i.view !== undefined);
  if (finished) {
    const source = i.view?.tests ?? i.stream?.tests ?? [];
    return {
      kind: 'final',
      rows: source.map(reportedRow),
      summary: summaryOf(i.view, i.stream),
      previousLabel: null
    };
  }

  const started = i.stream !== undefined && i.stream.tests.length > 0;
  // Before the new run's first test or terminal event, the last finished rows stay on screen (Requirement 15.9).
  const waiting =
    i.stream === undefined || (!started && i.stream.status === 'queued');
  if (waiting && i.previous !== undefined) {
    return {
      kind: 'previous',
      rows: i.previous.tests.map(reportedRow),
      summary: null,
      previousLabel: 'Previous run'
    };
  }
  if (i.stream === undefined) {
    return { kind: 'empty', rows: [], summary: null, previousLabel: null };
  }

  const reported = i.stream.tests.map(reportedRow);
  if (i.mode !== 'run') {
    return { kind: 'live', rows: reported, summary: null, previousLabel: null };
  }
  const reportedOrdinals = new Set(reported.map((row) => row.ordinal));
  const active =
    i.stream.status === 'compiling' || i.stream.status === 'running';
  let runningAssigned = false;
  const rows: ResultRow[] = i.samples.map((_, index) => {
    const ordinal = index + 1;
    if (reportedOrdinals.has(ordinal))
      return reported.find((row) => row.ordinal === ordinal) as ResultRow;
    if (active && !runningAssigned) {
      runningAssigned = true;
      return placeholder(ordinal, 'running');
    }
    return placeholder(ordinal, 'queued');
  });
  return { kind: 'live', rows, summary: null, previousLabel: null };
}
