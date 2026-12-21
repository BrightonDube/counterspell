// State for the authored hint ladder. Rungs are revealed strictly in order, one request at a time.
// A response for any other rung is ignored, so a late answer can never show a hint out of order.
export interface RevealedHint {
  rung: number;
  text: string;
}

export interface LadderState {
  total: number;
  revealed: RevealedHint[];
  pending: number | null;
  error: string | null;
  capReached: boolean;
  /** Set by `markComplete` once the server reports no further rung. Optional so older literal states stay valid. */
  complete?: boolean;
}

export function initialLadder(total: number): LadderState {
  return { total, revealed: [], pending: null, error: null, capReached: false };
}

/** The next rung to ask for, or null when one is pending, the ladder is done or the cap was reached. */
export function requestNext(state: LadderState): {
  state: LadderState;
  rung: number | null;
} {
  const done = state.revealed.length >= state.total;
  if (
    state.pending !== null ||
    done ||
    state.capReached ||
    state.complete === true
  ) {
    return { state, rung: null };
  }
  const rung = state.revealed.length + 1;
  return { state: { ...state, pending: rung, error: null }, rung };
}

/** Reveals the pending rung. Any other rung is ignored. */
export function receiveRung(
  state: LadderState,
  rung: number,
  text: string
): LadderState {
  if (state.pending !== rung) return state;
  // A rung hydrated while its request was in flight is already shown. Keep the shown text once.
  if (state.revealed.some((hint) => hint.rung === rung)) {
    return { ...state, pending: null };
  }
  return {
    ...state,
    pending: null,
    revealed: [...state.revealed, { rung, text }]
  };
}

/** Records a failed request for the pending rung. Revealed hints are kept and no text is invented. */
export function failRung(
  state: LadderState,
  rung: number,
  message: string
): LadderState {
  if (state.pending !== rung) return state;
  return { ...state, pending: null, error: message };
}

/** Records that the daily AI cap was reached, so the ladder stops asking. */
export function markCapReached(state: LadderState): LadderState {
  return { ...state, pending: null, capReached: true };
}

/**
 * Adds rungs the server already revealed (for example after a reload), in rung order, once each.
 * Rungs already shown are kept. A pending request is left as it is.
 */
export function hydrate(
  state: LadderState,
  revealed: readonly RevealedHint[]
): LadderState {
  const byRung = new Map<number, RevealedHint>();
  for (const hint of [...state.revealed, ...revealed]) {
    if (!byRung.has(hint.rung)) byRung.set(hint.rung, hint);
  }
  const merged = [...byRung.values()].sort((a, b) => a.rung - b.rung);
  return { ...state, revealed: merged };
}

/** Records that the server has no further rung. No more rungs are requested, and a late reply is ignored. */
export function markComplete(state: LadderState): LadderState {
  return { ...state, pending: null, complete: true };
}
