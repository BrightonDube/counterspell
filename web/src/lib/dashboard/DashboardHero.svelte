<script lang="ts">
  // dashboard-grimoire-v3 T30 and T32: the dashboard hero. The text zone features one problem chosen by the shared
  // selector, shows at most one concept chip and a random-unsolved button. The art zone holds the scene, the pale
  // wraith and the Familiar. Requirements 10.1 to 10.8, 1.4, 2.2, 3.5, 5.5, 5.7.
  import '../design/page-type.css';
  import './dashboard-hero.css';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { loadCatalogue } from '../catalogue/client';
  import { pickRandomUnsolved } from '../catalogue/random-unsolved';
  import SceneStage from '../scene/SceneStage.svelte';
  import Wraith from '../scene/Wraith.svelte';
  import DashboardFamiliar from './DashboardFamiliar.svelte';
  import { selectPrimaryAction } from './summary';
  import type {
    DashboardSubmission,
    ReviewSummary,
    SuggestedChallenge
  } from './types';

  let {
    suggestedChallenges,
    reviewSummary,
    latest = null,
    userKey = null
  }: {
    suggestedChallenges: SuggestedChallenge[];
    reviewSummary: ReviewSummary | null;
    latest?: DashboardSubmission | null;
    userKey?: string | null;
  } = $props();

  const action = $derived(
    selectPrimaryAction({ suggestedChallenges, reviewSummary })
  );

  /** The one concept chip: the review's concept, or the first concept of the featured suggestion. */
  const chip = $derived.by(() => {
    if (action.primary.slug === null) return null;
    if (action.primary.kind === 'review' && reviewSummary)
      return reviewSummary.nextReview.concept;
    return suggestedChallenges[0]?.concepts[0] ?? null;
  });

  let busy = $state(false);
  let message = $state('');

  /** Opens a random unsolved problem. Failures and an empty pool keep the learner on the page with a message. */
  async function openRandomUnsolved() {
    busy = true;
    message = '';
    try {
      const list = await loadCatalogue();
      const picked = pickRandomUnsolved(list.problems, Math.random);
      if (picked === null) {
        message = 'Every spell is solved.';
      } else {
        await goto(resolve('/problems/[slug]', { slug: picked.slug }));
      }
    } catch {
      message = 'The catalogue could not load.';
    } finally {
      busy = false;
    }
  }
</script>

<section class="dashboard-hero">
  <div class="hero-text">
    <p class="eyebrow type-supporting">
      {action.primary.kind === 'review'
        ? 'Spaced review'
        : action.primary.eyebrow}
    </p>

    <h2 id="hero-title" class="type-featured-title">
      <a
        href={action.primary.slug
          ? resolve('/problems/[slug]', { slug: action.primary.slug })
          : resolve('/problems')}
        class:focus-candle={true}
      >
        {action.primary.title}
      </a>
    </h2>
    {#if action.primary.kind === 'browse'}
      <p class="type-body invitation">Your first spell is waiting.</p>
    {/if}

    {#if chip}
      <a
        class="chip type-supporting"
        href={resolve(`/problems?concept=${chip.slug}`)}
        class:focus-candle={true}
      >
        {chip.name}
      </a>
    {/if}

    <p class="type-body reason">{action.primary.supportText}</p>

    {#if reviewSummary && reviewSummary.dueCount > 0}
      <p class="type-supporting due">Reviews due: {reviewSummary.dueCount}</p>
    {/if}

    <div class="hero-actions">
      <a
        class="cta"
        href={action.primary.slug
          ? resolve('/problems/[slug]', { slug: action.primary.slug })
          : resolve('/problems')}
        class:focus-candle={true}
      >
        {action.primary.ctaLabel}
      </a>
      <button
        type="button"
        class="random-btn"
        aria-busy={busy}
        onclick={openRandomUnsolved}
        class:focus-candle={true}
      >
        Random unsolved
      </button>
      <span class="random-status" role="status">{message}</span>
    </div>
  </div>

  <div class="hero-art">
    <SceneStage variant="hero" />
    <div class="wraith-slot">
      <Wraith name="wraith-pale" />
    </div>
    <div class="familiar-slot">
      <DashboardFamiliar {latest} {userKey} />
    </div>
  </div>
</section>

<style>
  .hero-text {
    display: grid;
    gap: 0.75rem;
    align-content: center;
    min-width: 0;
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
