// Pure dashboard summary and next-action selection (dashboard-redesign T03, DR-1/DR-2/DR-5).
import { subtractUtcMonths } from './heatmap';
import type {
  ActivityDayStats,
  Difficulty,
  ReviewSummary,
  SuggestedChallenge
} from './types';

export interface DifficultySlice {
  difficulty: Difficulty;
  count: number;
  percent: number;
}

export interface PrimaryActionInput {
  suggestedChallenges: SuggestedChallenge[];
  reviewSummary: ReviewSummary | null;
}

export interface PrimaryAction {
  kind: 'review' | 'challenge' | 'browse';
  slug: string | null;
  title: string;
  difficulty: Difficulty | null;
  eyebrow: string;
  supportText: string;
  href: string;
  ctaLabel: string;
}

export interface PrimaryActionSelection {
  primary: PrimaryAction;
  secondary: SuggestedChallenge[];
}

export function difficultyDistribution(
  counts: Record<Difficulty, number>,
  total: number
): DifficultySlice[] {
  return (['easy', 'medium', 'hard'] as const).map((difficulty) => {
    const count = counts[difficulty];
    return {
      difficulty,
      count,
      percent: total === 0 ? 0 : (count / total) * 100
    };
  });
}

/**
 * Counts the days with at least one distinct problem in the 12 UTC months up to and including `today`.
 * A day exactly 12 months before `today` is outside the window, and so is any day after `today`.
 */
export function summariseActivity(
  activityStats: readonly ActivityDayStats[],
  today: string
): { activeDays12Months: number } {
  const cutoff = subtractUtcMonths(today, 12);
  return {
    activeDays12Months: activityStats.filter(
      (day) =>
        day.distinctProblems > 0 && day.date > cutoff && day.date <= today
    ).length
  };
}

export function selectPrimaryAction(
  input: PrimaryActionInput
): PrimaryActionSelection {
  const reviewChallenge = input.reviewSummary?.nextReview.challenge ?? null;
  if (input.reviewSummary) {
    const conceptName = input.reviewSummary.nextReview.concept.name;
    const dueText = `${input.reviewSummary.dueCount} ${input.reviewSummary.dueCount === 1 ? 'review' : 'reviews'} due. Next concept: ${conceptName}.`;
    if (!reviewChallenge) {
      return {
        primary: {
          kind: 'review',
          slug: null,
          title: `Review ${conceptName}`,
          difficulty: null,
          eyebrow: 'Spaced repetition',
          supportText: `${dueText} No unsolved published challenge is available for this review.`,
          href: '/problems',
          ctaLabel: 'Browse catalogue'
        },
        secondary: input.suggestedChallenges
      };
    }
    const selectionText =
      reviewChallenge.kind === 'sibling'
        ? 'Practises the same concept.'
        : `General challenge: no unsolved problem linked to ${conceptName} is available.`;
    return {
      primary: {
        kind: 'review',
        slug: reviewChallenge.slug,
        title: reviewChallenge.title,
        difficulty: reviewChallenge.difficulty,
        eyebrow: 'Spaced repetition',
        supportText: `${dueText} ${selectionText}`,
        href: `/problems/${reviewChallenge.slug}`,
        ctaLabel: 'Start practice'
      },
      secondary: input.suggestedChallenges.filter(
        (challenge) => challenge.slug !== reviewChallenge.slug
      )
    };
  }

  const first = input.suggestedChallenges[0];
  if (first) {
    const conceptNames = first.concepts
      .map((concept) => concept.name)
      .join(', ');
    const reason =
      first.reason === 'practice_weak_concept'
        ? 'Practice a weak concept'
        : 'Follow the learning track';
    return {
      primary: {
        kind: 'challenge',
        slug: first.slug,
        title: first.title,
        difficulty: first.difficulty,
        eyebrow: 'Recommended next',
        supportText: conceptNames
          ? `${reason}: ${conceptNames}.`
          : `${reason}.`,
        href: `/problems/${first.slug}`,
        ctaLabel: 'Start practice'
      },
      secondary: input.suggestedChallenges.slice(1)
    };
  }

  return {
    primary: {
      kind: 'browse',
      slug: null,
      title: 'Browse the problem catalogue',
      difficulty: null,
      eyebrow: 'No recommendation yet',
      supportText: 'Choose a published problem to begin practising.',
      href: '/problems',
      ctaLabel: 'Browse catalogue'
    },
    secondary: []
  };
}
