// Property tests for the dashboard parser's additive fields (dashboard-grimoire-v3 T11, Property 1).
// Requirements 19.6, 19.8, 19.9 (and 1.3, 1.6 for legacy bodies). Each property runs 100 generated bodies.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ContractError } from '../contract';
import { parseDashboard, type DashboardView } from './types';

/** A valid legacy body with one judged run, one activity day and a solved count of 3. */
function legacyBody(): Record<string, unknown> {
  return {
    solved: { total: 3, by_difficulty: { easy: 1, medium: 1, hard: 1 } },
    streak: {
      current_days: 1,
      active_today: true,
      last_activity_date: '2026-11-15'
    },
    weak_concepts: [],
    recent_submissions: [],
    active_submissions: [],
    suggested_challenges: [],
    activity_days: ['2026-11-15'],
    activity_stats: [
      {
        date: '2026-11-15',
        distinct_problems: 1,
        completed_submits: 2,
        accepted_submits: 1
      }
    ],
    recent_judged_submissions: [
      {
        id: '00000000-0000-0000-0000-00000000abcd',
        problem_slug: 'two-sum',
        problem: { slug: 'two-sum', title: 'Two Sum', difficulty: 'easy' },
        lang: 'python',
        mode: 'submit',
        status: 'completed',
        verdict: 'accepted',
        passed: 3,
        total: 3,
        score: 10,
        created_at: '2026-11-15T08:00:00Z',
        finished_at: '2026-11-15T08:00:02Z'
      }
    ]
  };
}

/** The four additive values for one generated body. `undefined` means the key is left out. */
interface Additive {
  publishedTotal: number | null | undefined;
  attempts: number | null | undefined;
  familiarMood: number | null | undefined;
  ghostFound: boolean | null | undefined;
}

const additiveArb: fc.Arbitrary<Additive> = fc.record({
  publishedTotal: fc.oneof(
    fc.constant(undefined),
    fc.constant(null),
    fc.integer({ min: 3, max: 5000 })
  ),
  attempts: fc.oneof(
    fc.constant(undefined),
    fc.constant(null),
    fc.integer({ min: 2, max: 5000 })
  ),
  familiarMood: fc.oneof(
    fc.constant(undefined),
    fc.constant(null),
    fc.integer({ min: 1, max: 5 })
  ),
  ghostFound: fc.oneof(fc.constant(undefined), fc.constant(null), fc.boolean())
});

/** Puts the additive values into a legacy body. Undefined values leave their key out entirely. */
function extend(additive: Additive): Record<string, unknown> {
  const body = legacyBody();
  const solved = body.solved as Record<string, unknown>;
  const day = (body.activity_stats as Record<string, unknown>[])[0];
  const judged = (
    body.recent_judged_submissions as Record<string, unknown>[]
  )[0];
  if (additive.publishedTotal !== undefined) {
    solved.published_total = additive.publishedTotal;
  }
  if (additive.attempts !== undefined) day.attempts = additive.attempts;
  if (additive.familiarMood !== undefined) {
    judged.familiar_mood = additive.familiarMood;
  }
  if (additive.ghostFound !== undefined) {
    judged.ghost_found = additive.ghostFound;
  }
  return body;
}

/** The parsed values of the fields that existed before the additive change. */
function legacyFields(view: DashboardView) {
  return {
    total: view.solved.total,
    byDifficulty: view.solved.byDifficulty,
    activity: view.activityStats.map((day) => [
      day.date,
      day.distinctProblems,
      day.completedSubmits,
      day.acceptedSubmits
    ]),
    judged: view.recentJudgedSubmissions.map((run) => [
      run.id,
      run.problemSlug,
      run.verdict,
      run.passed,
      run.total,
      run.score
    ])
  };
}

describe('dashboard parser additive fields (Property 1)', () => {
  // Breaks if any combination of absent, null or valid additive fields changes a legacy field or the mapped value.
  it('accepts any mix of absent, null and valid additive fields and keeps the legacy fields unchanged', () => {
    const baseline = legacyFields(parseDashboard(legacyBody()));
    fc.assert(
      fc.property(additiveArb, (additive) => {
        const view = parseDashboard(extend(additive));
        expect(legacyFields(view)).toEqual(baseline);
        expect(view.solved.publishedTotal).toBe(
          additive.publishedTotal ?? null
        );
        expect(view.activityStats[0]?.attempts).toBe(additive.attempts ?? null);
        expect(view.recentJudgedSubmissions[0]?.familiarMood).toBe(
          additive.familiarMood ?? null
        );
        expect(view.recentJudgedSubmissions[0]?.ghostFound).toBe(
          additive.ghostFound ?? null
        );
      }),
      { numRuns: 100 }
    );
  });

  // Breaks if one out-of-range or wrongly typed additive value is accepted instead of throwing ContractError (requirement 19.8).
  it('throws ContractError for any single out-of-range or wrongly typed additive value', () => {
    const invalidArb = fc.oneof(
      fc.record({
        field: fc.constant('published'),
        value: fc.integer({ min: 0, max: 2 })
      }),
      fc.record({
        field: fc.constant('published'),
        value: fc.integer({ max: -1 })
      }),
      fc.record({
        field: fc.constant('attempts'),
        value: fc.integer({ min: 0, max: 1 })
      }),
      fc.record({
        field: fc.constant('attempts'),
        value: fc.integer({ max: -1 })
      }),
      fc.record({
        field: fc.constant('mood'),
        value: fc.oneof(
          fc.integer({ max: 0 }),
          fc.integer({ min: 6, max: 100 })
        )
      }),
      fc.record({
        field: fc.constant('ghost'),
        value: fc.oneof(fc.string(), fc.integer())
      })
    );
    fc.assert(
      fc.property(invalidArb, (bad) => {
        const body = legacyBody();
        const solved = body.solved as Record<string, unknown>;
        const day = (body.activity_stats as Record<string, unknown>[])[0];
        const judged = (
          body.recent_judged_submissions as Record<string, unknown>[]
        )[0];
        if (bad.field === 'published') solved.published_total = bad.value;
        if (bad.field === 'attempts') day.attempts = bad.value;
        if (bad.field === 'mood') judged.familiar_mood = bad.value;
        if (bad.field === 'ghost') judged.ghost_found = bad.value;
        expect(() => parseDashboard(body)).toThrow(ContractError);
      }),
      { numRuns: 100 }
    );
  });
});
