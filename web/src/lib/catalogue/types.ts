// View models for `GET /api/problems`, the public Grimoire catalogue. The server JSON is snake_case. The parser
// checks every field and maps it to the camelCase shape the Grimoire page reads. A malformed body throws a
// ContractError, so the page shows its error state instead of guessing values.
import {
  asRecord,
  readArray,
  readEnum,
  readOptionalInt,
  readString,
  type RawRecord
} from '../contract';
import { DIFFICULTIES, type Difficulty } from '../dashboard/types';

/** The most rows one list response holds. It matches the server's `LIST_CAP` (raised from 200 to 500). */
export const CATALOGUE_CAP = 500;
/** A learner's progress on one problem, or `null` for an anonymous caller. */
export const SOLVE_STATUSES = ['solved', 'attempted', 'unattempted'] as const;
export type SolveStatus = (typeof SOLVE_STATUSES)[number];

/** Slugs, ids and tokens are short ASCII values. */
const TOKEN = 64;
/** Titles and names are at most 80 characters, and one character is at most four UTF-8 bytes. */
const TEXT = 320;
/** Counts can grow with the catalogue. */
const MAX_COUNT = 1_000_000;
/** A concept list is short. The server sends a handful of concepts per problem. */
const MAX_CONCEPTS = 50;

export interface CatalogueConcept {
  slug: string;
  name: string;
}

export interface CatalogueProblem {
  slug: string;
  title: string;
  difficulty: Difficulty;
  track: { slug: string; name: string };
  concepts: CatalogueConcept[];
  status: SolveStatus | null;
}

export interface CatalogueList {
  problems: CatalogueProblem[];
  /** Every published problem, or `null` when the server does not send the count. */
  totalPublished: number | null;
}

/** Parses the `GET /api/problems` body. Throws ContractError when a field is missing or out of range. */
export function parseCatalogue(raw: unknown): CatalogueList {
  const path = 'catalogue';
  const record = asRecord(raw, path);
  const problems = readArray(
    record,
    'problems',
    path,
    CATALOGUE_CAP,
    parseCatalogueProblem
  );
  const totalPublished =
    readOptionalInt(record, 'total_published', path, 0, MAX_COUNT) ?? null;
  return { problems, totalPublished };
}

function parseCatalogueProblem(value: unknown, path: string): CatalogueProblem {
  const record = asRecord(value, path);
  return {
    slug: readString(record, 'slug', path, TOKEN),
    title: readString(record, 'title', path, TEXT),
    difficulty: readEnum(record, 'difficulty', path, DIFFICULTIES),
    track: parseTrack(asRecord(record.track, `${path}.track`), `${path}.track`),
    concepts: readArray(record, 'concepts', path, MAX_CONCEPTS, parseConcept),
    status: readOptionalStatus(record, 'status', path)
  };
}

function parseTrack(
  record: RawRecord,
  path: string
): { slug: string; name: string } {
  return {
    slug: readString(record, 'slug', path, TOKEN),
    name: readString(record, 'name', path, TEXT)
  };
}

function parseConcept(value: unknown, path: string): CatalogueConcept {
  const record = asRecord(value, path);
  return {
    slug: readString(record, 'slug', path, TOKEN),
    name: readString(record, 'name', path, TEXT)
  };
}

/** Reads the caller's status. Anonymous callers get `null`, and any other word must be a known status. */
function readOptionalStatus(
  record: RawRecord,
  key: string,
  path: string
): SolveStatus | null {
  if (record[key] === undefined || record[key] === null) return null;
  return readEnum(record, key, path, SOLVE_STATUSES);
}
