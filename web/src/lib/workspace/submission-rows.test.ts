import { describe, expect, it } from 'vitest';
import type { LanguageSummary } from '../api/types';
import type { SubmissionHistoryItem } from '../submissions/types';
import { submissionRow } from './submission-rows';

const languages: LanguageSummary[] = [
  { id: 'python', displayName: 'Python', maxSourceBytes: 65536 }
];

const item = (
  overrides: Partial<SubmissionHistoryItem>
): SubmissionHistoryItem =>
  ({
    id: 'sub-1',
    problemSlug: 'two-sum',
    problem: null,
    mode: 'submit',
    lang: 'python',
    status: 'completed',
    verdict: 'accepted',
    passed: 3,
    total: 3,
    score: 100,
    createdAt: '2026-12-02T10:00:00.000Z',
    finishedAt: '2026-12-02T10:00:02.000Z',
    ...overrides
  }) as SubmissionHistoryItem;

describe('submissionRow', () => {
  // Requirement 11.2: mode label, verdict label, counts and the finish time.
  it('shows Submit, Accepted, the counts and the finish time for a finished accepted run', () => {
    const row = submissionRow(item({}), languages);
    expect(row).toMatchObject({
      modeLabel: 'Submit',
      verdictLabel: 'Accepted',
      verdictKind: 'pass',
      counts: '3/3',
      lang: 'Python',
      whenIso: '2026-12-02T10:00:02.000Z'
    });
  });
  // Requirement 11.2: counts only when both numbers exist.
  it('shows no counts when the total is missing', () => {
    expect(submissionRow(item({ total: null }), languages).counts).toBeNull();
  });
  // Requirement 11.2: the lifecycle status is shown while no verdict exists.
  it('shows the status instead of a verdict while the run has none', () => {
    const row = submissionRow(
      item({ verdict: null, status: 'queued', finishedAt: null }),
      languages
    );
    expect(row).toMatchObject({
      verdictLabel: 'Queued',
      verdictKind: 'queued',
      whenIso: '2026-12-02T10:00:00.000Z'
    });
  });
  it('labels a Run row Run', () => {
    expect(submissionRow(item({ mode: 'run' }), languages).modeLabel).toBe(
      'Run'
    );
  });
});
