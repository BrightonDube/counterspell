// dashboard-grimoire-v3 T30: the hero text zone (Requirements 10.1, 10.2, 10.6, 10.7, 1.4, 2.2, 3.5). Each test names
// the break it catches. Fixtures are hand-written, so the expected text does not come from the code under test.
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import DashboardHero from './DashboardHero.svelte';
import type { ReviewCard, ReviewSummary, SuggestedChallenge } from './types';

afterEach(() => cleanup());

const sliding: SuggestedChallenge = {
	slug: 'longest-run',
	title: 'Longest run',
	difficulty: 'medium',
	concepts: [
		{ slug: 'sliding-window', name: 'Sliding window' },
		{ slug: 'arrays', name: 'Arrays' }
	],
	reason: 'practice_weak_concept'
};

const card = { state: 'review', due: '2026-12-03', version: 1 } as unknown as ReviewCard;

function review(dueCount: number): ReviewSummary {
	return {
		dueCount,
		nextReview: {
			concept: { slug: 'hash-maps', name: 'Hash maps' },
			card,
			challenge: { slug: 'two-sum', title: 'Two Sum', difficulty: 'easy', kind: 'sibling' }
		}
	};
}

describe('DashboardHero text zone', () => {
	// Breaks if a due review is ignored and the hero features a plain suggestion instead.
	it('features the review challenge and labels it Spaced review', () => {
		render(DashboardHero, {
			props: { suggestedChallenges: [sliding], reviewSummary: review(2) }
		});
		expect(screen.getByText('Spaced review')).toBeTruthy();
		expect(screen.getByRole('link', { name: /Two Sum/ })).toBeTruthy();
	});

	// Breaks if the hero features no problem when nothing is due.
	it('features the first suggested challenge when no review is due', () => {
		render(DashboardHero, {
			props: { suggestedChallenges: [sliding], reviewSummary: null }
		});
		expect(screen.getByText('Recommended next')).toBeTruthy();
		expect(screen.getByRole('link', { name: /Longest run/ })).toBeTruthy();
	});

	// Breaks if the hero crowds the page with several concept chips, which the design forbids.
	it('shows at most one concept chip, linking into the Grimoire filter', () => {
		render(DashboardHero, {
			props: { suggestedChallenges: [sliding], reviewSummary: null }
		});
		const chips = screen.getAllByRole('link', { name: /Sliding window|Arrays/ });
		expect(chips.length).toBe(1);
		expect(chips[0].getAttribute('href')).toBe('/problems?concept=sliding-window');
	});

	// Breaks if the reason sentence is written in the component instead of coming from the shared selector.
	it('shows the reason sentence from selectPrimaryAction', () => {
		render(DashboardHero, {
			props: { suggestedChallenges: [sliding], reviewSummary: null }
		});
		expect(screen.getByText('Practice a weak concept: Sliding window, Arrays.')).toBeTruthy();
	});

	// Breaks if a due line appears with nothing due, which would tell the learner a false task.
	it('shows the due line only when reviews are due', () => {
		const { unmount } = render(DashboardHero, {
			props: { suggestedChallenges: [sliding], reviewSummary: review(0) }
		});
		expect(screen.queryByText(/Reviews due:/)).toBeNull();
		unmount();
		render(DashboardHero, {
			props: { suggestedChallenges: [sliding], reviewSummary: review(3) }
		});
		expect(screen.getByText('Reviews due: 3')).toBeTruthy();
	});

	// Breaks if a new learner with no problems is left with an empty hero and no way to begin.
	it('invites a first spell and links to the Grimoire when nothing is featured', () => {
		render(DashboardHero, {
			props: { suggestedChallenges: [], reviewSummary: null }
		});
		expect(screen.getByText('Your first spell is waiting.')).toBeTruthy();
		expect(screen.getByRole('link', { name: /Browse the problem catalogue/ }).getAttribute('href')).toBe(
			'/problems'
		);
	});
});
