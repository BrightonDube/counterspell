import { describe, expect, it } from 'vitest';
import { loadSubmissionHistory } from './client';

describe('loadSubmissionHistory problem option', () => {
  // Requirement 28.3: the problem filter is sent only when given; the existing query is unchanged.
  it('adds problem= to the query only when a slug is given', async () => {
    const urls: string[] = [];
    const fetchImpl = async (url: string) => {
      urls.push(url);
      return new Response(JSON.stringify({ items: [], next_cursor: null }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    };
    await loadSubmissionHistory(undefined, { fetchImpl });
    await loadSubmissionHistory('cur 1', { fetchImpl, problem: 'two-sum' });
    expect(urls[0]).toBe('/api/submissions');
    expect(urls[1]).toBe('/api/submissions?before=cur%201&problem=two-sum');
  });
});
