// Contract tests for `GET /api/submissions` pages (dashboard-redesign DR-6).
import { describe, expect, it } from 'vitest';
import { ContractError } from '../contract';
import { parseSubmissionHistory } from './types';

const item = {
  id: '00000000-0000-0000-0000-00000000abcd',
  problem_slug: 'two-sum',
  problem: { slug: 'two-sum', title: 'Two Sum', difficulty: 'easy' },
  lang: 'python',
  mode: 'submit',
  status: 'completed',
  verdict: 'accepted',
  passed: 12,
  total: 12,
  score: 100,
  created_at: '2026-11-15T08:00:00Z',
  finished_at: '2026-11-15T08:00:02Z'
};

describe('parseSubmissionHistory', () => {
  // Breaks if pagination data is dropped before the page can load older rows.
  it('maps display-safe items and the opaque next cursor', () => {
    const page = parseSubmissionHistory({
      items: [item],
      next_cursor: 'cursor-1'
    });
    expect(page.items[0]?.id).toBe(item.id);
    expect(page.items[0]?.finishedAt).toBe('2026-11-15T08:00:02Z');
    expect(page.nextCursor).toBe('cursor-1');
  });

  // Breaks if a legacy row is hidden or given invented title/difficulty metadata when its catalogue problem is missing.
  it('keeps a row with missing catalogue metadata without inventing it', () => {
    const page = parseSubmissionHistory({
      items: [
        {
          ...item,
          id: '00000000-0000-0000-0000-00000000ef02',
          problem_slug: 'retired-problem',
          problem: null
        }
      ],
      next_cursor: null
    });
    expect(page.items[0]?.problemSlug).toBe('retired-problem');
    expect(page.items[0]?.problem).toBeNull();
  });

  // Breaks if duplicate rows make each-keys unstable or make one submission indistinguishable from another.
  it('rejects duplicate submission identifiers', () => {
    expect(() =>
      parseSubmissionHistory({ items: [item, item], next_cursor: null })
    ).toThrow(ContractError);
  });
});

describe('parseSubmissionHistory pagination contract', () => {
  // Breaks if a malformed response without pagination state is mistaken for the truthful end of history.
  it('rejects a page whose next_cursor field is absent', () => {
    expect(() => parseSubmissionHistory({ items: [item] })).toThrow(
      ContractError
    );
  });
});
