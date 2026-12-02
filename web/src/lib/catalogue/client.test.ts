// Tests for the catalogue request (dashboard-grimoire-v3 T12, requirements 1.2, 1.6, 19.5). `fetch` is
// injected, so no test touches the network. Each test names the break it catches.
import { describe, expect, it } from 'vitest';
import { ApiRequestError } from '../api/client';
import { loadCatalogue } from './client';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

describe('loadCatalogue', () => {
  // Breaks if the Grimoire asks for another path, sends a user id, or drops the same-origin cookie policy.
  it('requests GET /api/problems through the shared request helper with the same-origin cookie policy', async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const fetchImpl = async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return jsonResponse(200, { problems: [], total_published: 0 });
    };

    const list = await loadCatalogue({ fetchImpl });

    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe('/api/problems');
    expect(calls[0]?.init?.method ?? 'GET').toBe('GET');
    expect(calls[0]?.init?.credentials).toBe('same-origin');
    expect(list).toEqual({ problems: [], totalPublished: 0 });
  });

  // Breaks if a server failure shows the Grimoire rows instead of the error path.
  it('fails with the server code for a 500 response', async () => {
    const fetchImpl = async () =>
      jsonResponse(500, { code: 'internal', message: 'raw SQL detail' });

    const error = await loadCatalogue({ fetchImpl }).catch(
      (caught: unknown) => caught
    );

    expect(error).toBeInstanceOf(ApiRequestError);
    expect((error as ApiRequestError).status).toBe(500);
    expect((error as ApiRequestError).message).not.toContain('raw SQL');
  });

  // Breaks if a malformed 200 body reaches the page as typed rows.
  it('rejects a 200 body that is not a catalogue list', async () => {
    const fetchImpl = async () => jsonResponse(200, { problems: 'nope' });

    const error = await loadCatalogue({ fetchImpl }).catch(
      (caught: unknown) => caught
    );

    expect(error).toBeInstanceOf(ApiRequestError);
    expect((error as ApiRequestError).code).toBe('malformed_response');
  });
});
