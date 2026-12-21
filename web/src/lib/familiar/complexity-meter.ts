// Model for the complexity meter. It takes only the measured fact, never the live guess, so a guess cannot
// move a marker. Position is the class index over the class order, so the track is evenly spaced.
import type { ComplexityFact } from './types';

/** The class order from crates/common/src/familiar/class.rs. */
export const CLASS_ORDER = [
  '1',
  'log n',
  'n',
  'n log n',
  'n^2',
  'n^3',
  '2^n'
] as const;

const O_LABELS: Record<(typeof CLASS_ORDER)[number], string> = {
  '1': 'O(1)',
  'log n': 'O(log n)',
  n: 'O(n)',
  'n log n': 'O(n log n)',
  'n^2': 'O(n²)',
  'n^3': 'O(n³)',
  '2^n': 'O(2ⁿ)'
};

export interface MeterMarker {
  index: number;
  position: number;
  label: string;
  hollow: boolean;
}

export interface MeterModel {
  kind: 'empty' | 'measured';
  measured: MeterMarker | null;
  reference: { index: number; position: number; label: string } | null;
  caption: string;
}

/** Turns a class such as `n^2` into its Big-O label, for example `O(n²)`. Unknown classes give `O(?)`. */
export function oNotation(cls: string): string {
  return (O_LABELS as Record<string, string>)[cls] ?? 'O(?)';
}

function classIndex(cls: string): number {
  return (CLASS_ORDER as readonly string[]).indexOf(cls);
}

/** Builds the meter. An absent or unknown fact gives the empty track and "Not measured yet". */
export function meterModel(fact: ComplexityFact | undefined): MeterModel {
  const empty: MeterModel = {
    kind: 'empty',
    measured: null,
    reference: null,
    caption: 'Not measured yet'
  };
  if (fact === undefined) return empty;
  const index = classIndex(fact.measuredClass);
  if (index < 0) return empty;

  const top = CLASS_ORDER.length - 1;
  const measured: MeterMarker = {
    index,
    position: index / top,
    label: oNotation(fact.measuredClass),
    hollow: fact.confidence === 'low'
  };
  const refIndex = classIndex(fact.reference);
  const reference =
    refIndex < 0
      ? null
      : {
          index: refIndex,
          position: refIndex / top,
          label: oNotation(fact.reference)
        };

  const lowNote = fact.confidence === 'low' ? ' (low confidence)' : '';
  const caption =
    reference === null
      ? `Looks ${measured.label}${lowNote}`
      : `Looks ${measured.label}, reference ${reference.label}${lowNote}`;
  return { kind: 'measured', measured, reference, caption };
}
