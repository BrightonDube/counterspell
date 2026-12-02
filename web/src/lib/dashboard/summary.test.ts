// Tests for dashboard summary and primary-action models (dashboard-redesign T03, DR-1/DR-2/DR-5).
import { describe, expect, it } from 'vitest';
import {
  difficultyDistribution,
  selectPrimaryAction,
  summariseActivity,
  type PrimaryActionInput
} from './summary';

const input: PrimaryActionInput = {
  suggestedChallenges: [
    {
      slug: 'arrays-two',
      title: 'Arrays Two',
      difficulty: 'easy',
      concepts: [{ slug: 'arrays', name: 'Arrays' }],
      reason: 'continue_track'
    },
    {
      slug: 'maps-four',
      title: 'Maps Four',
      difficulty: 'hard',
      concepts: [{ slug: 'hash-maps', name: 'Hash maps' }],
      reason: 'practice_weak_concept'
    }
  ],
  reviewSummary: null
};

describe('difficultyDistribution', () => {
  // Breaks if difficulty proportions are invented or all-zero data renders as a fake full bar.
  it('returns truthful proportions and preserves zero totals', () => {
    expect(difficultyDistribution({ easy: 1, medium: 2, hard: 1 }, 4)).toEqual([
      { difficulty: 'easy', count: 1, percent: 25 },
      { difficulty: 'medium', count: 2, percent: 50 },
      { difficulty: 'hard', count: 1, percent: 25 }
    ]);
    expect(difficultyDistribution({ easy: 0, medium: 0, hard: 0 }, 0)).toEqual([
      { difficulty: 'easy', count: 0, percent: 0 },
      { difficulty: 'medium', count: 0, percent: 0 },
      { difficulty: 'hard', count: 0, percent: 0 }
    ]);
  });

  // Breaks if independent integer rounding makes the visual proportions sum to 99% or 101% (DR-1).
  it('keeps fractional widths truthful instead of independently rounding slices', () => {
    const slices = difficultyDistribution({ easy: 1, medium: 1, hard: 1 }, 3);
    for (const slice of slices) {
      expect(slice.percent).toBeCloseTo(100 / 3, 6);
    }
    expect(slices.reduce((sum, slice) => sum + slice.percent, 0)).toBeCloseTo(
      100,
      6
    );
  });
});

describe('summariseActivity', () => {
  // Breaks if active days count rows rather than days with meaningful distinct-problem practice.
  it('counts only positive distinct-problem days in the bounded trailing-year data', () => {
    expect(
      summariseActivity(
        [
          {
            date: '2026-11-26',
            distinctProblems: 2,
            completedSubmits: 3,
            acceptedSubmits: 1,
            attempts: null
          },
          {
            date: '2026-11-25',
            distinctProblems: 0,
            completedSubmits: 0,
            acceptedSubmits: 0,
            attempts: null
          },
          {
            date: '2026-11-24',
            distinctProblems: 1,
            completedSubmits: 1,
            acceptedSubmits: 0,
            attempts: null
          }
        ],
        '2026-11-26'
      )
    ).toEqual({ activeDays12Months: 2 });
  });

  // Breaks if a day exactly twelve UTC months back is counted, or a future day is counted (requirement 11.4).
  it('excludes the day exactly 12 UTC months before today and any day after today', () => {
    const day = (date: string) => ({
      date,
      distinctProblems: 1,
      completedSubmits: 1,
      acceptedSubmits: 0,
      attempts: null
    });
    expect(
      summariseActivity(
        [
          day('2025-12-02'),
          day('2025-12-03'),
          day('2026-12-02'),
          day('2026-12-03')
        ],
        '2026-12-02'
      )
    ).toEqual({ activeDays12Months: 2 });
  });
});

describe('selectPrimaryAction', () => {
  // Breaks if due reviews lose priority, violating spaced repetition before discovery.
  it('makes a due review the primary action and removes duplicate secondary challenges', () => {
    const action = selectPrimaryAction({
      ...input,
      reviewSummary: {
        dueCount: 2,
        nextReview: {
          concept: { slug: 'hash-maps', name: 'Hash maps' },
          card: { state: 'review', due: '2026-11-26T08:00:00Z', version: 1 },
          challenge: {
            kind: 'sibling',
            slug: 'maps-four',
            title: 'Maps Four',
            difficulty: 'hard'
          }
        }
      }
    });
    expect(action.primary).toMatchObject({
      kind: 'review',
      slug: 'maps-four',
      eyebrow: 'Spaced repetition',
      href: '/problems/maps-four'
    });
    expect(action.primary.supportText).toContain('2 reviews due');
    expect(action.primary.supportText).toContain('Hash maps');
    expect(action.primary.supportText).toContain('Practises the same concept');
    expect(action.secondary.map((challenge) => challenge.slug)).toEqual([
      'arrays-two'
    ]);
  });

  // Breaks if a due review disappears merely because no linked unsolved challenge is available (DR-2).
  it('keeps the due review concept primary when its challenge is absent', () => {
    const action = selectPrimaryAction({
      ...input,
      reviewSummary: {
        dueCount: 1,
        nextReview: {
          concept: { slug: 'hash-maps', name: 'Hash maps' },
          card: { state: 'review', due: '2026-11-26T08:00:00Z', version: 1 },
          challenge: null
        }
      }
    });
    expect(action.primary).toMatchObject({
      kind: 'review',
      slug: null,
      title: 'Review Hash maps',
      eyebrow: 'Spaced repetition',
      href: '/problems',
      ctaLabel: 'Browse catalogue'
    });
    expect(action.primary.supportText).toContain('1 review due');
    expect(action.primary.supportText).toContain(
      'No unsolved published challenge is available'
    );
    expect(action.secondary.map((challenge) => challenge.slug)).toEqual([
      'arrays-two',
      'maps-four'
    ]);
  });

  // Breaks if a normal fallback is mislabelled as concept practice, contrary to the fixed dashboard-fsrs decision.
  it('labels a normal review fallback as a general challenge, not a sibling', () => {
    const action = selectPrimaryAction({
      ...input,
      reviewSummary: {
        dueCount: 1,
        nextReview: {
          concept: { slug: 'hash-maps', name: 'Hash maps' },
          card: { state: 'review', due: '2026-11-26T08:00:00Z', version: 1 },
          challenge: {
            kind: 'normal',
            slug: 'arrays-two',
            title: 'Arrays Two',
            difficulty: 'easy'
          }
        }
      }
    });
    expect(action.primary).toMatchObject({
      kind: 'review',
      slug: 'arrays-two',
      ctaLabel: 'Start practice'
    });
    expect(action.primary.supportText).toContain('General challenge');
    expect(action.primary.supportText).toContain(
      'no unsolved problem linked to Hash maps is available'
    );
    expect(action.primary.supportText).not.toContain(
      'Practises the same concept'
    );
  });

  // Breaks if the first factual suggestion is buried under secondary recommendations.
  it('uses the first suggestion when no review is due and derives factual support copy', () => {
    const action = selectPrimaryAction(input);
    expect(action.primary).toMatchObject({
      kind: 'challenge',
      slug: 'arrays-two',
      eyebrow: 'Recommended next',
      href: '/problems/arrays-two'
    });
    expect(action.primary.supportText).toContain('Follow the learning track');
    expect(action.primary.supportText).toContain('Arrays');
    expect(action.secondary.map((challenge) => challenge.slug)).toEqual([
      'maps-four'
    ]);
  });

  // Breaks if an empty dashboard fabricates a recommendation instead of offering only catalogue browsing.
  it('does not invent a recommended challenge when the backend returns none', () => {
    const action = selectPrimaryAction({
      suggestedChallenges: [],
      reviewSummary: null
    });
    expect(action.primary).toMatchObject({
      kind: 'browse',
      href: '/problems',
      title: 'Browse the problem catalogue'
    });
    expect(action.secondary).toEqual([]);
  });
});
