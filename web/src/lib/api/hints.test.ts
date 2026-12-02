// Tests for the authored hint adapter and the hint panel (ide-workspace T17). Each test names the break it catches.
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { loadRevealedHints, requestAuthoredHint } from './hints';
import { ApiRequestError } from './client';
import { ContractError } from '../contract';
import HintPanel from '../workspace/HintPanel.svelte';
import {
  initialLadder,
  receiveRung,
  requestNext
} from '../workspace/hint-ladder';

afterEach(() => {
  cleanup();
});

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' }
  });
}

describe('requestAuthoredHint', () => {
  // Breaks if the rung or submission is sent in the wrong shape, so the server reveals the wrong hint.
  it('posts the submission and the requested rung', async () => {
    let body: unknown;
    const fetchImpl = async (_url: string, init?: RequestInit) => {
      body = JSON.parse(init?.body as string);
      // test-change: HNT-1. `POST /api/hints` answers with `body` (HintView in counterspell-common),
      // not `text`. The old fixture used a field the server never sends, so the real ladder
      // never showed a hint.
      return jsonResponse({
        rung: 2,
        source: 'ladder',
        body: 'Look at the inner loop.'
      });
    };
    const hint = await requestAuthoredHint('sub-1', 2, { fetchImpl });
    expect(body).toEqual({ submission_id: 'sub-1', rung: 2 });
    expect(hint).toEqual({ rung: 2, text: 'Look at the inner loop.' });
  });

  // Breaks if a reply without the server's `body` field is shown as a hint, which would put
  // invented or empty text on the ladder.
  it('refuses a reply that has no body', async () => {
    const fetchImpl = async () =>
      jsonResponse({ rung: 2, source: 'ladder', text: 'Wrong field.' });
    await expect(
      requestAuthoredHint('sub-1', 2, { fetchImpl })
    ).rejects.toBeInstanceOf(ApiRequestError);
  });

  // Breaks if a hint for a different rung is accepted, which would put the wrong text under the wrong number.
  it('refuses a reply for a different rung', async () => {
    const fetchImpl = async () =>
      jsonResponse({ rung: 3, source: 'ladder', body: 'Too far ahead.' });
    await expect(
      requestAuthoredHint('sub-1', 2, { fetchImpl })
    ).rejects.toBeInstanceOf(ApiRequestError);
  });
});

describe('HintPanel', () => {
  // Breaks if hint text is parsed as markup, which would run whatever the hint contains.
  it('shows hint text as plain text', () => {
    const ladder = receiveRung(
      requestNext(initialLadder(2)).state,
      1,
      '<img src=x onerror="alert(1)"> nudge'
    );
    const { container } = render(HintPanel, {
      props: { ladder, onNext: () => {} }
    });
    expect(container.querySelector('img')).toBeNull();
    expect(
      screen.getByText(/<img src=x onerror="alert\(1\)"> nudge/)
    ).toBeTruthy();
  });

  // Breaks if a second click is allowed while a hint is loading, which would reveal two rungs from one press.
  it('disables the next-hint button while a rung is loading', async () => {
    let clicks = 0;
    const ladder = requestNext(initialLadder(2)).state;
    render(HintPanel, { props: { ladder, onNext: () => (clicks += 1) } });
    const button = screen.getByRole('button', {
      name: /loading hint/i
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    await fireEvent.click(button);
    expect(clicks).toBe(0);
  });
});

describe('nextRung and loadRevealedHints', () => {
  // Requirement 10.2: an absent or null next_rung means no further rung.
  it('reads an absent or null next_rung as null, and 1 to 10 as the rung', async () => {
    const { nextRung } = await import('./hints');
    expect(nextRung({})).toBeNull();
    expect(nextRung({ next_rung: null })).toBeNull();
    expect(nextRung({ next_rung: 3 })).toBe(3);
  });
  // Requirement 10.2: any other next_rung is refused.
  it('refuses a next_rung outside 1 to 10', async () => {
    const { nextRung } = await import('./hints');
    expect(() => nextRung({ next_rung: 0 })).toThrow(ContractError);
    expect(() => nextRung({ next_rung: 11 })).toThrow(ContractError);
    expect(() => nextRung({ next_rung: 'two' })).toThrow(ContractError);
  });
  // Requirement 10.2: the ladder comes from GET /api/hints, and ai and quota are ignored.
  it('loads the ladder and next rung, and ignores the ai and quota parts', async () => {
    let url = '';
    const fetchImpl = async (requested: string) => {
      url = requested;
      return jsonResponse({
        ladder: [
          { rung: 1, body: 'Start small.' },
          { rung: 2, body: 'Look at the loop.' }
        ],
        ai: [{ body: 'ignored' }],
        next_rung: 3,
        quota: { used: 1, limit: 10 }
      });
    };
    const revealed = await loadRevealedHints('sub 1', { fetchImpl });
    expect(url).toBe('/api/hints?submission_id=sub%201');
    expect(revealed).toEqual({
      ladder: [
        { rung: 1, text: 'Start small.' },
        { rung: 2, text: 'Look at the loop.' }
      ],
      nextRung: 3
    });
  });
});
