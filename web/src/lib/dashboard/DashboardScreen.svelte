<script lang="ts">
  // Compact signed-in dashboard (dashboard-redesign T09, DR-1/DR-2/DR-5). It keeps the existing
  // four load phases, but presents only factual backend data in a scanable hierarchy.
  import { untrack } from 'svelte';
  import { resolve } from '$app/paths';
  import { ApiRequestError } from '../api/client';
  import { session } from '../auth/session.svelte.js';
  import { loadDashboard } from './client';
  import {
    reasonLabel,
    runStatusLabel,
    submissionModeLabel,
    submissionResultLine,
    submissionToneClass
  } from './labels';
  import type { DashboardSubmission, DashboardView } from './types';
  import NavEntry from '../nav/NavEntry.svelte';
  import AnimatedJacko from '../familiar/AnimatedJacko.svelte';
  import ContributionHeatmap from './ContributionHeatmap.svelte';
  import {
    difficultyDistribution,
    selectPrimaryAction,
    summariseActivity
  } from './summary';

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

  function failureText(count: number): string {
    return count === 1 ? '1 failed attempt' : `${count} failed attempts`;
  }

  function judgedSubmissionMeta(run: DashboardSubmission): string {
    const resultLine = submissionResultLine(run);
    return resultLine
      ? `${run.lang} · Submit · ${resultLine}`
      : `${run.lang} · Submit`;
  }

  function titleCase(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function activePracticeRuns(view: DashboardView): DashboardSubmission[] {
    return view.activeSubmissions;
  }

  const INLINE_SPACE = ' ';
  const LINK_FOCUS =
    'rounded-sm underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-focus focus-visible:outline-none';
  const QUIET_PANEL =
    'rounded-xl border border-border/70 bg-surface/72 backdrop-blur-sm';
</script>

<section class="space-y-7 text-text" aria-labelledby="dashboard-title">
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
    <div
      class="{QUIET_PANEL} flex flex-col items-center gap-4 py-8 text-center"
    >
      <AnimatedJacko mood="orange" size={96} />
      <p role="status" class="text-text-muted">Loading dashboard</p>
    </div>
  {:else if phase.kind === 'signed_out'}
    <div class="{QUIET_PANEL} space-y-3 p-5">
      <p class="text-text-muted">
        Sign in to see your progress, recent submissions and next problems.
      </p>
      <a
        href={resolve('/login?return_to=/dashboard')}
        class="inline-block rounded-md bg-accent-candle px-4 py-2 font-medium text-bg hover:bg-accent-candle-glow focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-focus focus-visible:outline-none"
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
        class="rounded-md border border-border-strong bg-raised px-4 py-2 hover:bg-surface focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-focus focus-visible:outline-none"
      >
        Try again
      </button>
    </div>
  {:else}
    {@const view = phase.view}
    {@const distribution = difficultyDistribution(
      view.solved.byDifficulty,
      view.solved.total
    )}
    {@const activity = summariseActivity(
      view.activityStats,
      new Date().toISOString().slice(0, 10)
    )}
    {@const action = selectPrimaryAction(view)}
    {@const reviewCount = view.reviewSummary?.dueCount ?? 0}
    {@const activeRuns = activePracticeRuns(view)}

    {#if hasNoActivity(view)}
      <div
        class="{QUIET_PANEL} flex flex-col items-center gap-4 p-5 text-center sm:flex-row sm:items-start sm:text-left"
      >
        <AnimatedJacko mood="orange" size={96} centre={false} />
        <div class="space-y-2">
          <h2 class="text-lg font-semibold">No practice yet</h2>
          <p class="text-text-muted">
            Run a problem to see truthful counts, streaks and submissions here.
          </p>
        </div>
      </div>
    {/if}

    <section aria-label="Practice summary" class="{QUIET_PANEL} p-4 sm:p-5">
      {#if view.recentJudgedSubmissions[0]?.verdict === 'accepted'}
        <div
          class="mb-4 flex items-center gap-3 border-b border-border/60 pb-3"
        >
          <AnimatedJacko mood="poison" size={40} />
          <p class="text-sm text-success">
            Your newest judged submission was accepted.
          </p>
        </div>
      {/if}
      {#if activeRuns.length > 0}
        <div
          class="mb-4 border-b border-border/60 pb-3 text-sm text-text-muted"
        >
          <span class="font-medium text-text">Active now:</span>
          {#each activeRuns as run, index (run.id)}
            {#if index > 0}<span aria-hidden="true"> · </span>{/if}
            {#if run.problem}
              {@const problem = run.problem}
              <a
                href={resolve('/problems/[slug]', { slug: problem.slug })}
                class="text-accent-moss {LINK_FOCUS}"
              >
                {problem.title}
              </a>
            {:else}
              <span class="font-medium text-text">{run.problemSlug}</span>
              <span aria-hidden="true"> · </span><span>
                Problem details unavailable
              </span>
            {/if}
            <span>
              · {submissionModeLabel(run.mode)} · {runStatusLabel(
                run.status,
                run.verdict
              )}
            </span>
          {/each}
        </div>
      {/if}
      <div class="grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
        <div>
          <p class="text-sm text-text-muted">Problems solved</p>
          <p class="mt-1 text-3xl font-semibold tabular-nums">
            {view.solved.total}
          </p>
        </div>
        <div>
          <p class="text-sm text-text-muted">Current streak</p>
          <p class="mt-1 text-3xl font-semibold tabular-nums">
            {view.streak.currentDays}{INLINE_SPACE}<span
              class="text-sm font-normal text-text-muted"
            >
              {view.streak.currentDays === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p class="mt-1 text-xs text-text-muted">
            {view.streak.activeToday
              ? 'Practised today'
              : view.streak.lastActivityDate
                ? `Last practised ${view.streak.lastActivityDate}`
                : 'No streak yet'}
          </p>
        </div>
        <div>
          <p class="text-sm text-text-muted">Active days · 12 months</p>
          <p class="mt-1 text-3xl font-semibold tabular-nums">
            {activity.activeDays12Months}
          </p>
        </div>
        <div>
          <p class="text-sm text-text-muted">Reviews due</p>
          <p class="mt-1 text-3xl font-semibold tabular-nums">{reviewCount}</p>
          {#if reviewCount > 0}<p class="mt-1 text-xs text-accent-candle">
              Spaced repetition
            </p>{/if}
        </div>
      </div>
      <div class="mt-5 border-t border-border/60 pt-4">
        <div
          role="img"
          aria-label={`Difficulty distribution: Easy ${distribution[0].count}, Medium ${distribution[1].count}, Hard ${distribution[2].count}`}
          class="flex h-2 overflow-hidden rounded-full bg-raised"
        >
          {#each distribution as slice (slice.difficulty)}
            <span
              class={slice.difficulty === 'easy'
                ? 'bg-accent-moss'
                : slice.difficulty === 'medium'
                  ? 'bg-accent-candle'
                  : 'bg-info'}
              style:width={`${slice.percent}%`}
            ></span>
          {/each}
        </div>
        <dl class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-text-muted">
          {#each distribution as slice (slice.difficulty)}
            <div class="flex gap-1.5">
              <dt>{titleCase(slice.difficulty)}</dt>
              <dd class="font-medium text-text tabular-nums">{slice.count}</dd>
            </div>
          {/each}
        </dl>
      </div>
    </section>

    <section
      aria-label="Next practice"
      class="rounded-xl border border-border-strong bg-raised/88 p-5 sm:p-6"
    >
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="max-w-2xl">
          <div class="flex flex-wrap items-center gap-3">
            <h2 class="text-xl font-semibold">
              <a
                href={action.primary.slug
                  ? resolve('/problems/[slug]', { slug: action.primary.slug })
                  : resolve('/problems')}
                class="text-text {LINK_FOCUS}"
              >
                {action.primary.title}
              </a>
            </h2>
            {#if action.primary.kind === 'review'}
              <span
                class="text-xs font-medium tracking-wide text-accent-candle uppercase"
              >
                Spaced repetition
              </span>
            {/if}
          </div>
          <p class="mt-2 text-sm text-text-muted">
            {action.primary.supportText}
          </p>
          {#if action.primary.difficulty}
            <p class="mt-1 text-sm text-text-muted">
              {titleCase(action.primary.difficulty)}
            </p>
          {/if}
        </div>
        <a
          href={action.primary.slug
            ? resolve('/problems/[slug]', { slug: action.primary.slug })
            : resolve('/problems')}
          class="rounded-md bg-accent-candle px-4 py-2 font-medium text-bg hover:bg-accent-candle-glow focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-focus focus-visible:outline-none"
        >
          {action.primary.ctaLabel}
        </a>
      </div>
    </section>

    <ContributionHeatmap activityStats={view.activityStats} />

    <div class="grid items-start gap-7 lg:grid-cols-2">
      <section aria-labelledby="weak-title" class="space-y-3">
        <h2 id="weak-title" class="text-lg font-semibold">
          Concepts to revisit
        </h2>
        {#if view.weakConcepts.length === 0}
          <p class="text-sm text-text-muted">No failed concepts yet.</p>
        {:else}
          <ul class="divide-y divide-border/60 border-y border-border/60">
            {#each view.weakConcepts as concept (concept.slug)}
              <li class="flex items-baseline justify-between gap-3 py-3">
                <span class="font-medium">{concept.name}</span>
                <span class="text-sm text-text-muted">
                  {failureText(concept.failureCount)}
                </span>
              </li>
            {/each}
          </ul>
        {/if}
      </section>

      <section aria-labelledby="recent-title" class="space-y-3">
        <div class="flex items-baseline justify-between gap-3">
          <h2 id="recent-title" class="text-lg font-semibold">
            Recent submissions
          </h2>
          <a
            href={resolve('/dashboard/submissions')}
            class="text-sm text-accent-moss {LINK_FOCUS}"
          >
            View all submissions
          </a>
        </div>
        {#if view.recentJudgedSubmissions.length === 0}
          <p class="text-sm text-text-muted">No judged submissions yet.</p>
        {:else}
          <ol class="divide-y divide-border/60 border-y border-border/60">
            {#each view.recentJudgedSubmissions.slice(0, 5) as run (run.id)}
              <li class="py-3">
                <div
                  class="flex flex-wrap items-baseline justify-between gap-2"
                >
                  {#if run.problem}
                    {@const problem = run.problem}
                    <a
                      href={resolve('/problems/[slug]', {
                        slug: problem.slug
                      })}
                      class="font-medium text-accent-moss {LINK_FOCUS}"
                    >
                      {problem.title}
                    </a>
                  {:else}
                    <span class="font-medium text-text">
                      {run.problemSlug}
                    </span>
                  {/if}
                  <span
                    class={`text-sm font-medium ${submissionToneClass(run)}`}
                  >
                    {runStatusLabel(run.status, run.verdict)}
                  </span>
                </div>
                {#if run.problem === null}
                  <p class="mt-1 text-sm text-text-muted">
                    Problem details unavailable
                  </p>
                {/if}
                <p class="mt-1 text-sm text-text-muted">
                  {judgedSubmissionMeta(run)}
                </p>
              </li>
            {/each}
          </ol>
        {/if}
      </section>
    </div>

    <section aria-labelledby="more-title" class="space-y-3">
      <div class="flex items-baseline justify-between gap-3">
        <h2 id="more-title" class="text-lg font-semibold">More challenges</h2>
        <a
          href={resolve('/problems')}
          class="text-sm text-accent-moss {LINK_FOCUS}"
        >
          Browse catalogue
        </a>
      </div>
      {#if action.secondary.length === 0}
        <p class="text-sm text-text-muted">
          No further recommendations right now.
        </p>
      {:else}
        <ol class="divide-y divide-border/60 border-y border-border/60">
          {#each action.secondary as challenge (challenge.slug)}
            <li
              class="flex flex-wrap items-baseline justify-between gap-3 py-3"
            >
              <div>
                <a
                  href={resolve('/problems/[slug]', { slug: challenge.slug })}
                  class="font-medium text-accent-moss {LINK_FOCUS}"
                >
                  {challenge.title}
                </a>
                <p class="mt-1 text-sm text-text-muted">
                  {titleCase(challenge.difficulty)} · {reasonLabel(
                    challenge.reason
                  )}
                </p>
              </div>
              {#if challenge.concepts.length > 0}
                <p class="text-sm text-text-muted">
                  {challenge.concepts.map((concept) => concept.name).join(', ')}
                </p>
              {/if}
            </li>
          {/each}
        </ol>
      {/if}
    </section>
  {/if}
</section>
