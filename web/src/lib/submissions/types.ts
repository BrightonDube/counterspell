// Contract types for `GET /api/submissions` (dashboard-redesign DR-6).
import {
  asRecord,
  ContractError,
  readArray,
  readString,
  type RawRecord
} from '../contract';
import {
  parseProblem,
  parseSubmissionFields,
  type ProblemSummary,
  type RecentSubmission
} from '../dashboard/types';

export interface SubmissionHistoryItem extends Omit<
  RecentSubmission,
  'problem'
> {
  problemSlug: string;
  problem: ProblemSummary | null;
}

export interface SubmissionHistoryPage {
  items: SubmissionHistoryItem[];
  nextCursor: string | null;
}

function parseSubmissionHistoryItem(
  value: unknown,
  path: string
): SubmissionHistoryItem {
  const record = asRecord(value, path);
  const problem = record.problem;
  return {
    problemSlug: readString(record, 'problem_slug', path, 64),
    problem: problem === null ? null : parseProblem(problem, `${path}.problem`),
    ...parseSubmissionFields(record, path)
  };
}

function parseNullableCursor(record: RawRecord, path: string): string | null {
  if (record.next_cursor === null) return null;
  return readString(record, 'next_cursor', path, 160);
}

export function parseSubmissionHistory(raw: unknown): SubmissionHistoryPage {
  const path = 'submissions';
  const record = asRecord(raw, path);
  const items = readArray(
    record,
    'items',
    path,
    50,
    parseSubmissionHistoryItem
  );
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id)) {
      throw new ContractError(`${path}.items`, 'duplicate submission id');
    }
    ids.add(item.id);
  }
  return {
    items,
    nextCursor: parseNullableCursor(record, path)
  };
}
