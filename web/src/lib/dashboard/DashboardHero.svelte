<script lang="ts">
	// dashboard-grimoire-v3 T30: the hero text zone. It features one problem chosen by the shared selector, shows at
	// most one concept chip and states the reason in plain words. Requirements 10.1, 10.2, 10.6, 10.7, 1.4, 2.2, 3.5.
	import '../design/page-type.css';
	import { selectPrimaryAction } from './summary';
	import type { ReviewSummary, SuggestedChallenge } from './types';

	let {
		suggestedChallenges,
		reviewSummary
	}: {
		suggestedChallenges: SuggestedChallenge[];
		reviewSummary: ReviewSummary | null;
	} = $props();

	const action = $derived(selectPrimaryAction({ suggestedChallenges, reviewSummary }));

	/** The one concept chip: the review's concept, or the first concept of the featured suggestion. */
	const chip = $derived.by(() => {
		if (action.primary.slug === null) return null;
		if (action.primary.kind === 'review' && reviewSummary) return reviewSummary.nextReview.concept;
		return suggestedChallenges[0]?.concepts[0] ?? null;
	});
</script>

<section class="hero-text" aria-labelledby="hero-title">
	<p class="eyebrow type-supporting">
		{action.primary.kind === 'review' ? 'Spaced review' : action.primary.eyebrow}
	</p>

	<h2 id="hero-title" class="type-featured-title">
		<a href={action.primary.href}>{action.primary.title}</a>
	</h2>
	{#if action.primary.kind === 'browse'}
		<p class="type-body invitation">Your first spell is waiting.</p>
	{/if}

	{#if chip}
		<a class="chip type-supporting" href={`/problems?concept=${chip.slug}`}>{chip.name}</a>
	{/if}

	<p class="type-body reason">{action.primary.supportText}</p>

	{#if reviewSummary && reviewSummary.dueCount > 0}
		<p class="type-supporting due">Reviews due: {reviewSummary.dueCount}</p>
	{/if}

	<a class="cta" href={action.primary.href}>{action.primary.ctaLabel}</a>
</section>

<style>
	.hero-text {
		display: grid;
		gap: 0.75rem;
		align-content: center;
	}

	.eyebrow,
	.reason,
	.due,
	.invitation {
		margin: 0;
		color: var(--text-muted);
	}

	h2 {
		margin: 0;
	}

	h2 a {
		color: var(--text);
		text-decoration: none;
	}

	h2 a:hover {
		text-decoration: underline;
	}

	.chip {
		justify-self: start;
		padding: 0.125rem 0.625rem;
		border: 1px solid var(--accent-moss-muted);
		border-radius: 999px;
		color: var(--accent-moss-strong);
		text-decoration: none;
	}

	.cta {
		justify-self: start;
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 1.25rem;
		border-radius: 0.5rem;
		background: var(--accent-candle);
		color: var(--bg);
		font-weight: 600;
		text-decoration: none;
	}

	.cta:hover {
		background: var(--accent-candle-glow);
	}
</style>
