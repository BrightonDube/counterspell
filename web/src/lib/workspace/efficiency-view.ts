// View model for the Efficiency tab. It states only what the server measured: bench sizes, bench points and
// the complexity fact. It never ranks a solution as the best possible and never reads the guess layer.
import type { RunStreamState } from '../runs/reducer';
import type { RunView } from '../runs/types';

export interface EfficiencyPoint {
  n: number;
  /** The formatted median, or null while the point is still pending. */
  median: string | null;
}

export interface EfficiencyFact {
  looks: string;
  confidence: string;
  reference: string;
  /** "1.3× the same-language baseline", or null when no baseline ratio exists. */
  ratio: string | null;
  matches: boolean;
}

export interface EfficiencyModel {
  kind: 'idle' | 'not_accepted' | 'no_bench' | 'measuring' | 'measured';
  /** The state sentence shown above the chart. */
  text: string;
  points: EfficiencyPoint[];
  fact: EfficiencyFact | null;
}

export interface EfficiencyInput {
  phase: string;
  stream?: RunStreamState;
  view?: RunView;
}

const CONFIDENCE_WORDS: Record<string, string> = {
  low: 'low confidence, a rough reading',
  medium: 'medium confidence',
  high: 'high confidence'
};

/** Formats a duration in nanoseconds as ns, µs, ms or s. The unit switches at 1 000 ns, 1 ms and 1 s. */
export function formatNs(ns: number): string {
  if (ns < 1_000) return `${Math.round(ns)} ns`;
  if (ns < 999_500) return `${Math.round(ns / 1_000)} µs`;
  if (ns < 999_500_000) return `${(ns / 1_000_000).toFixed(1)} ms`;
  return `${(ns / 1_000_000_000).toFixed(2)} s`;
}

/** Builds the Efficiency tab model. A fact exists only after a `complexity` event has arrived. */
export function efficiencyModel(i: EfficiencyInput): EfficiencyModel {
  if (i.stream === undefined && i.view === undefined) {
    return idle();
  }
  const terminal = i.stream?.terminal;
  const finished = terminal !== undefined || i.view?.terminal === true;
  const verdict =
    terminal?.kind === 'done' ? terminal.verdict : (i.view?.verdict ?? null);
  const accepted = verdict === 'accepted';

  if (finished && !accepted) {
    return {
      kind: 'not_accepted',
      text: 'Timing runs only after every test passes.',
      points: [],
      fact: null
    };
  }
  // A bench only starts after every test has passed, so an announced bench size is evidence of
  // acceptance while the run is still streaming (Requirement 19.1).
  const sizes = i.stream?.benchSizes ?? [];
  if (!accepted && sizes.length === 0) {
    return idle();
  }
  if (sizes.length === 0) {
    return {
      kind: 'no_bench',
      text: 'Correctness only. This problem has no timing check.',
      points: [],
      fact: null
    };
  }

  const points: EfficiencyPoint[] = sizes.map((n) => {
    const point = (i.stream?.benchPoints ?? []).find((p) => p.n === n);
    return { n, median: point === undefined ? null : formatNs(point.medianNs) };
  });
  const complexity = i.stream?.complexity;
  if (complexity === undefined) {
    return {
      kind: 'measuring',
      text: 'Measuring how the run time grows with input size.',
      points,
      fact: null
    };
  }
  const fact: EfficiencyFact = {
    looks: `Looks O(${complexity.measuredClass})`,
    confidence:
      CONFIDENCE_WORDS[complexity.confidence] ?? complexity.confidence,
    reference: `Reference O(${complexity.reference})`,
    ratio:
      complexity.ratioVsBaseline === null
        ? null
        : `${complexity.ratioVsBaseline.toFixed(1)}× the same-language baseline`,
    matches: complexity.measuredClass === complexity.reference
  };
  return {
    kind: 'measured',
    text: fact.matches
      ? 'Matches reference complexity'
      : 'Measured against the reference.',
    points,
    fact
  };
}

function idle(): EfficiencyModel {
  return {
    kind: 'idle',
    text: 'Submit a passing solution to measure how it scales.',
    points: [],
    fact: null
  };
}
