// Loads the signed-in learner's complete run/submission history (DR-6).
import { getJson, type RequestOptions } from '../api/client';
import { parseSubmissionHistory, type SubmissionHistoryPage } from './types';

export function loadSubmissionHistory(
  cursor?: string,
  options: RequestOptions = {}
): Promise<SubmissionHistoryPage> {
  const query = cursor ? `?before=${encodeURIComponent(cursor)}` : '';
  return getJson(`/api/submissions${query}`, parseSubmissionHistory, options);
}
