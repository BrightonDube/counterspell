<script lang="ts">
  // Complete authenticated run/submission history (dashboard-redesign T10, DR-6).
  import { untrack } from 'svelte';
  import { resolve } from '$app/paths';
  import { ApiRequestError } from '../api/client';
  import { session } from '../auth/session.svelte.js';
  import {
    runStatusLabel,
    submissionModeLabel,
    submissionResultLine,
    submissionToneClass
  } from '../dashboard/labels';
  import { loadSubmissionHistory } from './client';
  import { formatUtcTimestamp } from './format';
  import type { SubmissionHistoryItem, SubmissionHistoryPage } from './types';

  let {
    load = loadSubmissionHistory
  }: { load?: (cursor?: string) => Promise<SubmissionHistoryPage> } = $props();

  type Phase =
    | { kind: 'loading' }
    | { kind: 'signed_out' }
    | { kind: 'error'; message: string }
    | { kind: 'ready' };

  let phase = $state.raw<Phase>({ kind: 'loading' });
  let items = $state.raw<SubmissionHistoryItem[]>([]);
  let nextCursor = $state.raw<string | null>(null);
  let loadingMore = $state(false);
  let paginationError = $state<string | null>(null);

  async function loadPage(cursor?: string): Promise<void> {
    try {
      const page = await load(cursor);
      items = cursor ? [...items, ...page.items] : page.items;
      nextCursor = page.nextCursor;
      paginationError = null;
      phase = { kind: 'ready' };
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        phase = { kind: 'signed_out' };
      } else {
        const message =
          error instanceof Error
            ? error.message
            : 'Your submissions could not load. Try again.';
        if (cursor && items.length > 0) {
          paginationError = message;
        } else {
          phase = { kind: 'error', message };
        }
      }
    }
  }

  async function refresh(): Promise<void> {
    phase = { kind: 'loading' };
    await untrack(() => session.load()).catch(() => {});
    if (session.status === 'signed_out') {
      phase = { kind: 'signed_out' };
      return;
    }
    await loadPage();
  }

  async function loadOlder(): Promise<void> {
    if (!nextCursor || loadingMore) return;
    loadingMore = true;
    try {
      await loadPage(nextCursor);
    } finally {
      loadingMore = false;
    }
  }

  function historyMetaLine(run: SubmissionHistoryItem): string {
    const resultLine = submissionResultLine(run);
    const parts = [submissionModeLabel(run.mode), run.lang];
    if (resultLine) parts.push(resultLine);
    parts.push(`Started ${formatUtcTimestamp(run.createdAt)}`);
    if (run.finishedAt) {
      parts.push(`finished ${formatUtcTimestamp(run.finishedAt)}`);
    }
    return parts.join(' · ');
  }

  $effect(() => {
    void refresh();
  });
</script>

<section class="space-y-6 text-text" aria-labelledby="submissions-title">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 id="submissions-title" class="text-2xl font-semibold tracking-tight">
        Submission history
      </h1>
      <p class="mt-1 text-sm text-text-muted">
        Your complete run and judged submission history.
      </p>
    </div>
    <a
      href={resolve('/dashboard')}
      class="rounded-sm text-sm text-accent-moss underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none"
    >
      Back to dashboard
    </a>
  </div>

  {#if phase.kind === 'loading'}
    <p
      role="status"
      class="rounded-xl border border-border/70 bg-surface/72 p-5 text-text-muted"
    >
      Loading submissions
    </p>
  {:else if phase.kind === 'signed_out'}
    <div class="space-y-3 rounded-xl border border-border/70 bg-surface/72 p-5">
      <p class="text-text-muted">Sign in to see your submission history.</p>
      <a
        href={resolve('/login?return_to=/dashboard/submissions')}
        class="inline-block rounded-md bg-accent-candle px-4 py-2 font-medium text-bg"
      >
        Sign in
      </a>
    </div>
  {:else if phase.kind === 'error'}
    <div class="space-y-3 rounded-xl border border-border/70 bg-surface/72 p-5">
      <p role="alert" class="text-danger">{phase.message}</p>
      <button
        type="button"
        onclick={refresh}
        class="rounded-md border border-border-strong bg-raised px-4 py-2"
      >
        Try again
      </button>
    </div>
  {:else if items.length === 0}
    <p
      class="rounded-xl border border-border/70 bg-surface/72 p-5 text-text-muted"
    >
      No submissions yet.
    </p>
  {:else}
    <ol class="divide-y divide-border/60 border-y border-border/60">
      {#each items as run (run.id)}
        <li class="py-3">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            {#if run.problem}
              <a
                href={resolve('/problems/[slug]', { slug: run.problem.slug })}
                class="font-medium text-accent-moss underline-offset-4 hover:underline"
              >
                {run.problem.title}
              </a>
            {:else}
              <span class="font-medium">{run.problemSlug}</span>
            {/if}
            <span class={`text-sm font-medium ${submissionToneClass(run)}`}>
              {runStatusLabel(run.status, run.verdict)}
            </span>
          </div>
          {#if !run.problem}
            <p class="mt-1 text-xs text-text-subtle">
              Problem details unavailable
            </p>
          {/if}
          <p class="mt-1 text-sm text-text-muted">
            {historyMetaLine(run)}
          </p>
        </li>
      {/each}
    </ol>
    {#if paginationError}
      <p role="alert" class="text-sm text-danger">{paginationError}</p>
    {/if}
    {#if nextCursor}
      <button
        type="button"
        onclick={loadOlder}
        disabled={loadingMore}
        class="rounded-md border border-border-strong bg-raised px-4 py-2 hover:bg-surface disabled:opacity-60"
      >
        {loadingMore ? 'Loading…' : 'Load older submissions'}
      </button>
    {/if}
  {/if}
</section>
