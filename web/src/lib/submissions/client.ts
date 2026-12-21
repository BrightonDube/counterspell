// Loads the signed-in learner's complete run/submission history (DR-6).
import { getJson, type RequestOptions } from '../api/client';
import { parseSubmissionHistory, type SubmissionHistoryPage } from './types';

export interface SubmissionHistoryOptions extends RequestOptions {
  /** Keeps only this problem's rows (`problem=` query, Requirement 28). Omitted, the query is unchanged. */
  problem?: string;
}

export function loadSubmissionHistory(
  cursor?: string,
  options: SubmissionHistoryOptions = {}
): Promise<SubmissionHistoryPage> {
  const { problem, ...requestOptions } = options;
  const params: string[] = [];
  if (cursor) params.push(`before=${encodeURIComponent(cursor)}`);
  if (problem) params.push(`problem=${encodeURIComponent(problem)}`);
  const query = params.length > 0 ? `?${params.join('&')}` : '';
  return getJson(
    `/api/submissions${query}`,
    parseSubmissionHistory,
    requestOptions
  );
}
