// Row model for the Submissions tab. Every field comes from one history item. The verdict text is the
// stored verdict, or the lifecycle status while no verdict exists.
import type { LanguageSummary } from '../api/types';
import type { SubmissionHistoryItem } from '../submissions/types';
import type { VerdictKind } from './result-rows';

export interface SubmissionRow {
  id: string;
  modeLabel: 'Run' | 'Submit';
  verdictLabel: string;
  verdictKind: VerdictKind;
  counts: string | null;
  lang: string;
  when: string;
  whenIso: string;
}

const VERDICT_LABELS: Record<string, string> = {
  accepted: 'Accepted',
  wrong_answer: 'Wrong answer',
  runtime_error: 'Runtime error',
  time_limit: 'Time limit exceeded',
  memory_limit: 'Memory limit exceeded',
  output_limit: 'Output limit exceeded',
  compile_error: 'Compile error'
};

const STATUS_LABELS: Record<string, string> = {
  queued: 'Queued',
  claimed: 'Starting',
  compiling: 'Compiling',
  running: 'Running',
  ghost_hunting: 'Hunting a ghost',
  completed: 'Finished',
  failed: 'Failed',
  expired: 'Expired',
  internal_error: 'Internal error (not a wrong answer)'
};

/** Builds one row. `when` is the finish time when present, otherwise the creation time. */
export function submissionRow(
  item: SubmissionHistoryItem,
  languages: readonly LanguageSummary[]
): SubmissionRow {
  const language = languages.find((entry) => entry.id === item.lang);
  const verdictKnown = item.verdict !== null && item.verdict !== undefined;
  const verdictLabel = verdictKnown
    ? (VERDICT_LABELS[item.verdict as string] ?? (item.verdict as string))
    : (STATUS_LABELS[item.status] ?? item.status);
  const verdictKind: VerdictKind = !verdictKnown
    ? 'queued'
    : item.verdict === 'accepted'
      ? 'pass'
      : 'fail';
  const counts =
    item.passed !== null &&
    item.passed !== undefined &&
    item.total !== null &&
    item.total !== undefined
      ? `${item.passed}/${item.total}`
      : null;
  const whenIso = item.finishedAt ?? item.createdAt;
  return {
    id: item.id,
    modeLabel: item.mode === 'submit' ? 'Submit' : 'Run',
    verdictLabel,
    verdictKind,
    counts,
    lang: language?.displayName ?? item.lang,
    when: whenIso,
    whenIso
  };
}
