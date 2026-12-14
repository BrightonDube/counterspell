// The Run and Submit gate. The first failing condition gives the visible reason; the buttons stay
// disabled with that reason until every condition passes. `offeredLanguages` keeps the API order.
import type { LanguageSummary } from '../api/types';

export interface RunGateInput {
  languagesOffered: number;
  editorState: 'loading' | 'ready' | 'failed';
  inProgress: boolean;
  /** UTF-8 byte length of the editor source. */
  sourceBytes: number;
  maxSourceBytes: number;
  /** Epoch milliseconds after a 429 response, otherwise null. */
  retryAt: number | null;
  now: number;
}

export interface RunGate {
  enabled: boolean;
  reason: string | null;
}

/** Returns whether Run and Submit are allowed, and the first reason they are not. */
export function runGate(i: RunGateInput): RunGate {
  if (i.languagesOffered === 0) {
    return { enabled: false, reason: 'No language is enabled for this spell' };
  }
  if (i.editorState !== 'ready') {
    return { enabled: false, reason: 'The editor is still loading' };
  }
  if (i.inProgress) {
    return { enabled: false, reason: 'A run is in progress' };
  }
  if (i.sourceBytes > i.maxSourceBytes) {
    return {
      enabled: false,
      reason: `Your code is ${i.sourceBytes} bytes; the limit is ${i.maxSourceBytes} bytes`
    };
  }
  if (i.retryAt !== null && i.now < i.retryAt) {
    const seconds = Math.ceil((i.retryAt - i.now) / 1000);
    return { enabled: false, reason: `Wait ${seconds} s before running again` };
  }
  return { enabled: true, reason: null };
}

/** The languages the picker offers: API entries whose id is enabled for this problem, in API order. */
export function offeredLanguages(
  all: readonly LanguageSummary[],
  enabled: readonly string[]
): LanguageSummary[] {
  const allowed = new Set(enabled);
  const seen = new Set<string>();
  const out: LanguageSummary[] = [];
  for (const language of all) {
    if (allowed.has(language.id) && !seen.has(language.id)) {
      seen.add(language.id);
      out.push(language);
    }
  }
  return out;
}
