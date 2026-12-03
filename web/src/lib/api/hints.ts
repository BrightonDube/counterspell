// Authored hint requests. The server reveals one rung at a time, and the reply must name the same rung.
import {
  asRecord,
  ContractError,
  readArray,
  readInt,
  readString,
  type RawRecord
} from '../contract';
import { requestJson, type RequestOptions } from './client';

export interface AuthoredHint {
  rung: number;
  text: string;
  /** The rung the server will reveal next, or null at the end. Absent when the reply carried no `next_rung`. */
  nextRung?: number | null;
}

export interface RevealedHint {
  rung: number;
  text: string;
}

export interface RevealedHints {
  ladder: RevealedHint[];
  nextRung: number | null;
}

const MAX_HINT_BYTES = 4000;
const MAX_RUNG = 10;
const MAX_LADDER = 10;

/** Reads `next_rung`: absent or null means no further rung, 1 to 10 is a rung, anything else is refused. */
export function nextRung(source: RawRecord, path = 'hint'): number | null {
  const value = source.next_rung;
  if (value === undefined || value === null) return null;
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > MAX_RUNG
  ) {
    throw new ContractError(
      `${path}.next_rung`,
      'must be a rung from 1 to 10, or null'
    );
  }
  return value;
}

/** Asks the server for one authored hint rung for a submission. */
export function requestAuthoredHint(
  submissionId: string,
  rung: number,
  options: RequestOptions = {}
): Promise<AuthoredHint> {
  return requestJson(
    'POST',
    '/api/hints',
    (raw) => {
      const record = asRecord(raw, 'hint');
      const replied = readInt(record, 'rung', 'hint', 1, MAX_RUNG);
      if (replied !== rung) {
        throw new ContractError(
          'hint.rung',
          'the reply is for a different rung'
        );
      }
      const hint: AuthoredHint = {
        rung: replied,
        text: readString(record, 'body', 'hint', MAX_HINT_BYTES)
      };
      if (record.next_rung !== undefined)
        hint.nextRung = nextRung(record, 'hint');
      return hint;
    },
    { ...options, body: { submission_id: submissionId, rung } }
  );
}

/**
 * Loads the rungs already revealed for a submission, with the next rung. The `ai` and `quota` parts of
 * the reply are not read here.
 */
export function loadRevealedHints(
  submissionId: string,
  options: RequestOptions = {}
): Promise<RevealedHints> {
  return requestJson(
    'GET',
    `/api/hints?submission_id=${encodeURIComponent(submissionId)}`,
    (raw) => {
      const record = asRecord(raw, 'hints');
      const ladder = readArray(
        record,
        'ladder',
        'hints',
        MAX_LADDER,
        (item, path) => {
          const entry = asRecord(item, path);
          return {
            rung: readInt(entry, 'rung', path, 1, MAX_RUNG),
            text: readString(entry, 'body', path, MAX_HINT_BYTES)
          };
        }
      );
      return { ladder, nextRung: nextRung(record, 'hints') };
    },
    options
  );
}
