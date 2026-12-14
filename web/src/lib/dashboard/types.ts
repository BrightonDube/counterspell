// View models for `GET /api/dashboard`. The server JSON is snake_case. The parser checks every field and maps it
// to the camelCase shape the components read. A malformed response throws a ContractError, so the page can show
// its error state instead of guessing values.
import {
  asRecord,
  ContractError,
  readArray,
  readBool,
  readEnum,
  readInt,
  readOptionalInt,
  readString,
  type RawRecord
} from '../contract';

/** Catalogue difficulty levels, the same set the server's CHECK constraint allows. */
export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

const CARD_STATES = ['new', 'learning', 'review', 'relearning'] as const;
export type CardState = (typeof CARD_STATES)[number];

const REVIEW_KINDS = ['sibling', 'normal'] as const;
export type ReviewKind = (typeof REVIEW_KINDS)[number];

/** Why a problem was suggested. Both values are stable server codes. */
export const SUGGESTION_REASONS = [
  'practice_weak_concept',
  'continue_track'
] as const;
export type SuggestionReason = (typeof SUGGESTION_REASONS)[number];

/** Execution modes from the run-lifecycle `submissions.mode` CHECK constraint. */
export const RUN_MODES = ['run', 'submit'] as const;
export type RunMode = (typeof RUN_MODES)[number];

/** Run lifecycle values from the run-lifecycle `submissions.status` CHECK constraint. */
export const RUN_STATUSES = [
  'queued',
  'claimed',
  'compiling',
  'running',
  'ghost_hunting',
  'completed',
  'failed',
  'expired',
  'internal_error'
] as const;

/** User-code verdicts from the run-lifecycle `submissions.verdict` CHECK constraint. */
export const VERDICTS = [
  'accepted',
  'wrong_answer',
  'runtime_error',
  'time_limit',
  'memory_limit',
  'output_limit',
  'compile_error'
] as const;

/**
 * Titles and concept names are at most 80 characters, and one character is at most four UTF-8 bytes.
 * The cap is 80 times 4, so a valid long title is never rejected.
 */
const TEXT = 320;
/** Slugs, ids and tokens are short ASCII values. */
const TOKEN = 64;
/** A UTC timestamp as the server writes it, for example `2026-11-15T08:00:00Z`. */
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
/** A UTC calendar date, for example `2026-11-15`. */
const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** A run id as a canonical UUID string. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** The server caps every list. These limits match the server and reject a response that exceeds them. */
const MAX_RECENT = 10;
const MAX_RECENT_JUDGED = 5;
const MAX_ACTIVE_SUBMISSIONS = 100;
const MAX_SUGGESTIONS = 3;
const MAX_WEAK = 10;
const MAX_CONCEPTS = 50;
const MAX_ACTIVITY_DAYS = 366;
/** Counts can grow with the catalogue and the learner's history. */
const MAX_COUNT = 1_000_000;
/** The database column for a score is a 32-bit integer. */
const INT32_MIN = -2_147_483_648;
const INT32_MAX = 2_147_483_647;

export interface SolvedSummary {
  total: number;
  byDifficulty: Record<Difficulty, number>;
  /** Every published problem, or `null` when the server does not send the count yet. */
  publishedTotal: number | null;
}

export interface StreakSummary {
  currentDays: number;
  activeToday: boolean;
  lastActivityDate: string | null;
}

export interface WeakConcept {
  slug: string;
  name: string;
  failureCount: number;
  lastFailedAt: string;
}

export interface ProblemSummary {
  slug: string;
  title: string;
  difficulty: Difficulty;
}

export interface ActivityDayStats {
  date: string;
  distinctProblems: number;
  completedSubmits: number;
  acceptedSubmits: number;
  /** Run and Submit rows for the day, or `null` when the server does not send the count. */
  attempts: number | null;
}

export interface RecentSubmission {
  id: string;
  problem: ProblemSummary;
  lang: string;
  mode: RunMode;
  status: string;
  verdict: string | null;
  passed: number | null;
  total: number | null;
  score: number | null;
  createdAt: string;
  finishedAt: string | null;
}

/** An additive active/judged dashboard row. It keeps the recorded slug even when catalogue metadata is absent. */
export type DashboardSubmission = Omit<RecentSubmission, 'problem'> & {
  problemSlug: string;
  problem: ProblemSummary | null;
  /** The Familiar mood from 1 to 5 for a judged run, or `null` when none was recorded. */
  familiarMood: number | null;
  /** Whether a stored ghost event exists for the run, or `null` when the server does not send it. */
  ghostFound: boolean | null;
};

export interface ConceptRef {
  slug: string;
  name: string;
}

export interface SuggestedChallenge {
  slug: string;
  title: string;
  difficulty: Difficulty;
  concepts: ConceptRef[];
  reason: SuggestionReason;
}

export interface DashboardView {
  solved: SolvedSummary;
  streak: StreakSummary;
  activityDays: string[];
  weakConcepts: WeakConcept[];
  activityStats: ActivityDayStats[];
  recentSubmissions: RecentSubmission[];
  activeSubmissions: DashboardSubmission[];
  recentJudgedSubmissions: DashboardSubmission[];
  suggestedChallenges: SuggestedChallenge[];
  reviewSummary: ReviewSummary | null;
}

/** The guard fields of the earliest due review card. */
export interface ReviewCard {
  state: CardState;
  due: string;
  version: number;
}

/** A challenge offered with a review: a same-concept sibling or a normal fallback. */
export interface ReviewChallenge extends ProblemSummary {
  kind: ReviewKind;
}

/** The earliest due review. */
export interface NextReview {
  concept: ConceptRef;
  card: ReviewCard;
  challenge: ReviewChallenge | null;
}

/** The [stretch] spaced-repetition summary. Never present without at least one due card. */
export interface ReviewSummary {
  dueCount: number;
  nextReview: NextReview;
}

/** Parses the `GET /api/dashboard` body. Throws ContractError when a field is missing or out of range. */
export function parseDashboard(raw: unknown): DashboardView {
  const path = 'dashboard';
  const record = asRecord(raw, path);
  const solved = asRecord(record.solved, `${path}.solved`);
  const solvedTotal = readInt(solved, 'total', `${path}.solved`, 0, MAX_COUNT);
  const publishedTotal =
    readOptionalInt(
      solved,
      'published_total',
      `${path}.solved`,
      0,
      MAX_COUNT
    ) ?? null;
  if (publishedTotal !== null && publishedTotal < solvedTotal) {
    throw new ContractError(
      `${path}.solved.published_total`,
      'is below solved.total'
    );
  }
  const byDifficulty = asRecord(
    solved.by_difficulty,
    `${path}.solved.by_difficulty`
  );
  const streak = parseStreak(
    asRecord(record.streak, `${path}.streak`),
    `${path}.streak`
  );
  const weakConcepts = readArray(
    record,
    'weak_concepts',
    path,
    MAX_WEAK,
    parseWeakConcept
  );
  const recentSubmissions = readArray(
    record,
    'recent_submissions',
    path,
    MAX_RECENT,
    parseRecentSubmission
  );
  const activeSubmissions = readArray(
    record,
    'active_submissions',
    path,
    MAX_ACTIVE_SUBMISSIONS,
    parseDashboardSubmission
  );
  const suggestedChallenges = readArray(
    record,
    'suggested_challenges',
    path,
    MAX_SUGGESTIONS,
    parseSuggestion
  );
  const activityDays = readArray(
    record,
    'activity_days',
    path,
    MAX_ACTIVITY_DAYS,
    parseActivityDay
  );
  const activityStats = readArray(
    record,
    'activity_stats',
    path,
    MAX_ACTIVITY_DAYS,
    parseActivityStats
  );
  const recentJudgedSubmissions = readArray(
    record,
    'recent_judged_submissions',
    path,
    MAX_RECENT_JUDGED,
    parseDashboardSubmission
  );
  requireUnique(
    weakConcepts,
    (concept) => concept.slug,
    `${path}.weak_concepts`
  );
  requireUnique(
    recentSubmissions,
    (run) => run.id,
    `${path}.recent_submissions`
  );
  requireUnique(
    suggestedChallenges,
    (challenge) => challenge.slug,
    `${path}.suggested_challenges`
  );
  requireUnique(
    activeSubmissions,
    (run) => run.id,
    `${path}.active_submissions`
  );
  requireUnique(activityDays, (day) => day, `${path}.activity_days`);
  requireUnique(activityStats, (day) => day.date, `${path}.activity_stats`);
  requireUnique(
    recentJudgedSubmissions,
    (run) => run.id,
    `${path}.recent_judged_submissions`
  );
  return {
    solved: {
      total: solvedTotal,
      publishedTotal,
      byDifficulty: {
        easy: readInt(
          byDifficulty,
          'easy',
          `${path}.solved.by_difficulty`,
          0,
          MAX_COUNT
        ),
        medium: readInt(
          byDifficulty,
          'medium',
          `${path}.solved.by_difficulty`,
          0,
          MAX_COUNT
        ),
        hard: readInt(
          byDifficulty,
          'hard',
          `${path}.solved.by_difficulty`,
          0,
          MAX_COUNT
        )
      }
    },
    streak,
    activityDays,
    activityStats,
    weakConcepts,
    recentSubmissions,
    activeSubmissions,
    recentJudgedSubmissions,
    suggestedChallenges,
    reviewSummary:
      record.review_summary === null || record.review_summary === undefined
        ? null
        : parseReviewSummary(record.review_summary, `${path}.review_summary`)
  };
}

function parseActivityDay(value: unknown, path: string): string {
  if (typeof value !== 'string' || !DATE.test(value)) {
    throw new ContractError(path, 'expected a UTC date');
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    throw new ContractError(path, 'expected a real UTC date');
  }
  return value;
}

function parseActivityStats(value: unknown, path: string): ActivityDayStats {
  const record = asRecord(value, path);
  const distinctProblems = readInt(
    record,
    'distinct_problems',
    path,
    0,
    MAX_COUNT
  );
  const completedSubmits = readInt(
    record,
    'completed_submits',
    path,
    0,
    MAX_COUNT
  );
  const attempts =
    readOptionalInt(record, 'attempts', path, 0, MAX_COUNT) ?? null;
  // Every completed run is an attempt, and every distinct problem had at least one attempt.
  if (
    attempts !== null &&
    (attempts < completedSubmits || attempts < distinctProblems)
  ) {
    throw new ContractError(
      `${path}.attempts`,
      'is below the completed runs or the distinct problems of the day'
    );
  }
  return {
    date: parseActivityDay(record.date, `${path}.date`),
    distinctProblems,
    completedSubmits,
    acceptedSubmits: readInt(record, 'accepted_submits', path, 0, MAX_COUNT),
    attempts
  };
}

function parseStreak(record: RawRecord, path: string): StreakSummary {
  const currentDays = readInt(record, 'current_days', path, 0, MAX_COUNT);
  const activeToday = readBool(record, 'active_today', path);
  const lastActivityDate =
    readOptionalMatch(record, 'last_activity_date', path, DATE) ?? null;
  // A streak of days needs a last activity date, and "active today" means the streak is not empty.
  if (currentDays > 0 && lastActivityDate === null) {
    throw new ContractError(
      path,
      'a streak of days needs a last activity date'
    );
  }
  if (activeToday && currentDays === 0) {
    throw new ContractError(
      path,
      'an active learner has at least one day in the streak'
    );
  }
  return { currentDays, activeToday, lastActivityDate };
}

function parseWeakConcept(value: unknown, path: string): WeakConcept {
  const record = asRecord(value, path);
  return {
    slug: readString(record, 'slug', path, TOKEN),
    name: readString(record, 'name', path, TEXT),
    failureCount: readInt(record, 'failure_count', path, 0, MAX_COUNT),
    lastFailedAt: readMatching(record, 'last_failed_at', path, TIMESTAMP)
  };
}

export function parseProblem(value: unknown, path: string): ProblemSummary {
  const record = asRecord(value, path);
  return {
    slug: readString(record, 'slug', path, TOKEN),
    title: readString(record, 'title', path, TEXT),
    difficulty: readEnum(record, 'difficulty', path, DIFFICULTIES)
  };
}

export function parseSubmissionFields(
  record: RawRecord,
  path: string
): Omit<RecentSubmission, 'problem'> {
  return {
    id: readMatching(record, 'id', path, UUID),
    lang: readString(record, 'lang', path, TOKEN),
    mode: readEnum(record, 'mode', path, RUN_MODES),
    status: readEnum(record, 'status', path, RUN_STATUSES),
    verdict: readOptionalEnum(record, 'verdict', path, VERDICTS),
    passed: readOptionalInt(record, 'passed', path, 0, MAX_COUNT) ?? null,
    total: readOptionalInt(record, 'total', path, 0, MAX_COUNT) ?? null,
    score: readOptionalInt(record, 'score', path, INT32_MIN, INT32_MAX) ?? null,
    createdAt: readMatching(record, 'created_at', path, TIMESTAMP),
    finishedAt:
      readOptionalMatch(record, 'finished_at', path, TIMESTAMP) ?? null
  };
}

export function parseRecentSubmission(
  value: unknown,
  path: string
): RecentSubmission {
  const record = asRecord(value, path);
  return {
    problem: parseProblem(record.problem, `${path}.problem`),
    ...parseSubmissionFields(record, path)
  };
}

/** Parses an additive active/judged row whose catalogue metadata may be absent for legacy rows. */
function parseDashboardSubmission(
  value: unknown,
  path: string
): DashboardSubmission {
  const record = asRecord(value, path);
  const problemSlug = readString(record, 'problem_slug', path, TOKEN);
  const familiarMood =
    readOptionalInt(record, 'familiar_mood', path, 1, 5) ?? null;
  const ghostFound = readOptionalBoolean(record, 'ghost_found', path);
  const problem =
    record.problem === null
      ? null
      : parseProblem(record.problem, `${path}.problem`);
  if (problem !== null && problem.slug !== problemSlug) {
    throw new ContractError(
      `${path}.problem_slug`,
      'does not match the catalogue problem slug'
    );
  }
  return {
    problemSlug,
    problem,
    familiarMood,
    ghostFound,
    ...parseSubmissionFields(record, path)
  };
}

function parseConcept(value: unknown, path: string): ConceptRef {
  const record = asRecord(value, path);
  return {
    slug: readString(record, 'slug', path, TOKEN),
    name: readString(record, 'name', path, TEXT)
  };
}

function parseSuggestion(value: unknown, path: string): SuggestedChallenge {
  const record = asRecord(value, path);
  return {
    slug: readString(record, 'slug', path, TOKEN),
    title: readString(record, 'title', path, TEXT),
    difficulty: readEnum(record, 'difficulty', path, DIFFICULTIES),
    concepts: readArray(record, 'concepts', path, MAX_CONCEPTS, parseConcept),
    reason: readEnum(record, 'reason', path, SUGGESTION_REASONS)
  };
}

function parseReviewSummary(value: unknown, path: string): ReviewSummary {
  const record = asRecord(value, path);
  const dueCount = readInt(record, 'due_count', path, 1, MAX_COUNT);
  const next = asRecord(record.next_review, `${path}.next_review`);
  const card = asRecord(next.card, `${path}.next_review.card`);
  const challengeValue = next.challenge;
  return {
    dueCount,
    nextReview: {
      concept: parseConcept(next.concept, `${path}.next_review.concept`),
      card: {
        state: readEnum(card, 'state', `${path}.next_review.card`, CARD_STATES),
        due: readMatching(card, 'due', `${path}.next_review.card`, TIMESTAMP),
        version: readInt(
          card,
          'version',
          `${path}.next_review.card`,
          0,
          INT32_MAX
        )
      },
      challenge:
        challengeValue === null || challengeValue === undefined
          ? null
          : parseReviewChallenge(
              challengeValue,
              `${path}.next_review.challenge`
            )
    }
  };
}

function parseReviewChallenge(value: unknown, path: string): ReviewChallenge {
  const record = asRecord(value, path);
  return {
    slug: readString(record, 'slug', path, TOKEN),
    title: readString(record, 'title', path, TEXT),
    difficulty: readEnum(record, 'difficulty', path, DIFFICULTIES),
    kind: readEnum(record, 'kind', path, REVIEW_KINDS)
  };
}

/** Reads a required string that must match `pattern`. */
function readMatching(
  record: RawRecord,
  key: string,
  path: string,
  pattern: RegExp
): string {
  const value = readString(record, key, path, TOKEN);
  if (!pattern.test(value)) {
    throw new ContractError(`${path}.${key}`, 'has the wrong format');
  }
  return value;
}

/** Reads an optional string that must match `pattern` when it is present. */
function readOptionalMatch(
  record: RawRecord,
  key: string,
  path: string,
  pattern: RegExp
): string | undefined {
  if (record[key] === undefined || record[key] === null) return undefined;
  return readMatching(record, key, path, pattern);
}

/** Reads an optional boolean. Absent or `null` gives `null`; any other non-boolean throws. */
function readOptionalBoolean(
  record: RawRecord,
  key: string,
  path: string
): boolean | null {
  if (record[key] === undefined || record[key] === null) return null;
  return readBool(record, key, path);
}

/** Reads an optional string that must be one of the allowed values when it is present. */
function readOptionalEnum<T extends string>(
  record: RawRecord,
  key: string,
  path: string,
  allowed: readonly T[]
): T | null {
  if (record[key] === undefined || record[key] === null) return null;
  return readEnum(record, key, path, allowed);
}

/** Throws when two entries share the same key. Duplicate keys would break the page's rendering. */
function requireUnique<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  path: string
): void {
  const seen = new Set<string>();
  for (const item of items) {
    const key = keyOf(item);
    if (seen.has(key)) throw new ContractError(path, `repeats ${key}`);
    seen.add(key);
  }
}
