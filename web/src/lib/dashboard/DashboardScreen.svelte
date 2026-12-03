<script lang="ts">
  // Signed-in dashboard (dashboard-redesign T09; recomposed by dashboard-grimoire-v3 T46 and T47).
  // Layout: hero, stats strip, a 62:38 split of the candle ledger and recent submissions, then extra challenges.
  // The screen only composes panels from the loaded view. No panel fetches data here.
  import { untrack } from 'svelte';
  import { resolve } from '$app/paths';
  import { ApiRequestError } from '../api/client';
  import { session } from '../auth/session.svelte.js';
  import { loadDashboard } from './client';
  import type { DashboardView } from './types';
  import NavEntry from '../nav/NavEntry.svelte';
  import AnimatedJacko from '../familiar/AnimatedJacko.svelte';
  import Skeleton from '../shared/Skeleton.svelte';
  import DashboardHero from './DashboardHero.svelte';
  import StatsStrip from './StatsStrip.svelte';
  import CandleLedger from './CandleLedger.svelte';
  import ConceptChips from './ConceptChips.svelte';
  import RecentSubmissions from './RecentSubmissions.svelte';
  import ExtraChallenges from './ExtraChallenges.svelte';
  import { selectPrimaryAction } from './summary';
  import './dashboard-layout.css';

  let { load = loadDashboard }: { load?: () => Promise<DashboardView> } =
    $props();

  type Phase =
    | { kind: 'loading' }
    | { kind: 'signed_out' }
    | { kind: 'error'; message: string }
    | { kind: 'ready'; view: DashboardView };

  let phase = $state.raw<Phase>({ kind: 'loading' });

  async function refresh(): Promise<void> {
    phase = { kind: 'loading' };
    try {
      await untrack(() => session.load()).catch(() => {});
      if (session.status === 'signed_out') {
        phase = { kind: 'signed_out' };
        return;
      }
      phase = { kind: 'ready', view: await load() };
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        phase = { kind: 'signed_out' };
      } else {
        phase = {
          kind: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Your dashboard could not load. Try again.'
        };
      }
    }
  }

  $effect(() => {
    void refresh();
  });

  function hasNoActivity(view: DashboardView): boolean {
    return (
      view.solved.total === 0 &&
      view.recentSubmissions.length === 0 &&
      view.activeSubmissions.length === 0 &&
      view.activityDays.length === 0
    );
  }

  const LINK_FOCUS =
    'rounded-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-focus focus-visible:outline-none';
  const QUIET_PANEL =
    'rounded-xl border border-border/70 bg-surface/72 backdrop-blur-sm';
</script>

<section
  class="dash-page space-y-7 text-text"
  aria-labelledby="dashboard-title"
>
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 id="dashboard-title" class="text-2xl font-semibold tracking-tight">
        Dashboard
      </h1>
      <p class="mt-1 text-sm text-text-muted">
        What to practise next, and what your practice shows.
      </p>
    </div>
    {#if phase.kind === 'ready'}
      <NavEntry />
    {/if}
  </div>

  {#if phase.kind === 'loading'}
    <div class="dash-skeleton-stack" aria-busy="true">
      <p class="sr-only">Loading dashboard</p>
      <div class="{QUIET_PANEL} p-5" aria-hidden="true">
        <Skeleton height="260px" />
      </div>
      <div class="{QUIET_PANEL} p-4 sm:p-5" aria-hidden="true">
        <Skeleton height="96px" />
      </div>
      <div class="dash-split" aria-hidden="true">
        <div class="{QUIET_PANEL} p-4">
          <Skeleton aspectRatio="4 / 1" />
        </div>
        <div class="{QUIET_PANEL} space-y-3 p-4">
          <Skeleton height="56px" />
          <Skeleton height="56px" />
          <Skeleton height="56px" />
        </div>
      </div>
      <div class="{QUIET_PANEL} p-4" aria-hidden="true">
        <Skeleton height="112px" />
      </div>
      <AnimatedJacko mood="orange" size={48} />
    </div>
  {:else if phase.kind === 'signed_out'}
    <div class="{QUIET_PANEL} space-y-3 p-5">
      <p class="text-text-muted">
        Sign in to see your progress, recent submissions and next problems.
      </p>
      <a
        href={resolve('/login?return_to=/dashboard')}
        class="inline-block rounded-md bg-accent-candle px-4 py-2 font-medium text-bg hover:bg-accent-candle-glow focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-focus focus-visible:outline-none"
        class:focus-candle={true}
      >
        Sign in
      </a>
    </div>
  {:else if phase.kind === 'error'}
    <div class="{QUIET_PANEL} space-y-3 p-5">
      <p role="alert" class="text-danger">{phase.message}</p>
      <button
        type="button"
        onclick={refresh}
        class="rounded-md border border-border-strong bg-raised px-4 py-2 hover:bg-surface {LINK_FOCUS}"
        class:focus-candle={true}
      >
        Try again
      </button>
    </div>
  {:else}
    {@const view = phase.view}
    {@const today = new Date().toISOString().slice(0, 10)}
    {@const latest = view.recentJudgedSubmissions[0] ?? null}
    {@const action = selectPrimaryAction(view)}

    <div class="grid gap-7">
      {#if hasNoActivity(view)}
        <div
          class="{QUIET_PANEL} order-1 flex flex-col items-center gap-4 p-5 text-center sm:flex-row sm:items-start sm:text-left md:order-none"
        >
          <AnimatedJacko mood="orange" size={96} centre={false} />
          <div class="space-y-2">
            <h2 class="text-lg font-semibold">No practice yet</h2>
            <p class="text-text-muted">
              Run a problem to see truthful counts, streaks and submissions
              here.
            </p>
          </div>
        </div>
      {/if}

      <DashboardHero
        suggestedChallenges={view.suggestedChallenges}
        reviewSummary={view.reviewSummary}
        {latest}
        userKey={session.user?.id ?? null}
      />
    </div>

    <StatsStrip
      solved={view.solved}
      streak={view.streak}
      activityStats={view.activityStats}
      reviewSummary={view.reviewSummary}
      {today}
    />

    <div class="dash-split">
      <div class="{QUIET_PANEL} p-4 sm:p-5">
        <CandleLedger activityStats={view.activityStats} {today} />
        <ConceptChips weakConcepts={view.weakConcepts} />
      </div>
      <div class="{QUIET_PANEL} p-4 sm:p-5">
        <RecentSubmissions
          judged={view.recentJudgedSubmissions.slice(0, 10)}
          active={view.activeSubmissions}
          userKey={session.user?.id ?? null}
        />
      </div>
    </div>

    {#if action.secondary.length > 0}
      <section aria-labelledby="more-title" class="space-y-3">
        <div class="flex items-baseline justify-between gap-3">
          <h2 id="more-title" class="text-lg font-semibold">More challenges</h2>
          <a
            href={resolve('/problems')}
            class="text-sm text-accent-moss {LINK_FOCUS}"
            class:focus-candle={true}
          >
            Browse catalogue
          </a>
        </div>
        <ExtraChallenges challenges={action.secondary} />
      </section>
    {/if}
  {/if}
</section>
