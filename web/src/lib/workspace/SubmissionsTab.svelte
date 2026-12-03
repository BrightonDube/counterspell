<script lang="ts">
  import { resolve } from '$app/paths';
  // Submissions tab (workspace-v3 T41). Loads this spell's history through the history client. The `problem`
  // filter is sent only when the server supports it (Requirement 28, `filterSupported`). Otherwise the tab
  // links to the full history page.
  import type { LanguageSummary } from '../api/types';
  import { ApiRequestError } from '../api/client';
  import {
    loadSubmissionHistory,
    type SubmissionHistoryOptions
  } from '../submissions/client';
  import type { SubmissionHistoryPage } from '../submissions/types';
  import Skeleton from '../shared/Skeleton.svelte';
  import { submissionRow, type SubmissionRow } from './submission-rows';

  type Loader = (
    cursor?: string,
    options?: SubmissionHistoryOptions
  ) => Promise<SubmissionHistoryPage>;
  type Status = 'loading' | 'ready' | 'error' | 'unauthorized';

  let {
    problem,
    languages,
    filterSupported = false,
    signInHref,
    refreshKey = 0,
    loader = loadSubmissionHistory as Loader
  }: {
    problem: string;
    languages: LanguageSummary[];
    filterSupported?: boolean;
    signInHref: string;
    refreshKey?: number;
    loader?: Loader;
  } = $props();

  let rows = $state<SubmissionRow[]>([]);
  let cursor = $state<string | null>(null);
  let status = $state<Status>('loading');
  let loadingMore = $state(false);
  let shownRefresh = -1;

  async function fetchPage(before?: string) {
    const options: SubmissionHistoryOptions = filterSupported
      ? { problem }
      : {};
    try {
      const page = await loader(before, options);
      const next = page.items.map((item) => submissionRow(item, languages));
      rows = before ? [...rows, ...next] : next;
      cursor = page.nextCursor;
      status = 'ready';
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        status = 'unauthorized';
      } else {
        status = 'error';
      }
    } finally {
      loadingMore = false;
    }
  }

  function reload() {
    status = 'loading';
    void fetchPage();
  }

  function loadOlder() {
    if (!cursor) return;
    loadingMore = true;
    void fetchPage(cursor);
  }

  // Load on first display, and again when the parent changes `refreshKey` (for example after a run finishes).
  $effect(() => {
    // Without the server filter the tab makes no request and shows only the history link.
    if (!filterSupported) return;
    if (refreshKey !== shownRefresh) {
      shownRefresh = refreshKey;
      reload();
    }
  });
</script>

<section class="history" aria-labelledby="submissions-heading">
  <h2 id="submissions-heading">Submissions</h2>

  {#if !filterSupported}
    <p>
      <a href={resolve('/dashboard/submissions')}>
        See your full submission history
      </a>
    </p>
  {:else if status === 'loading' && rows.length === 0}
    <div class="skeleton-rows" aria-live="polite">
      <Skeleton height="2.25rem" />
      <Skeleton height="2.25rem" />
      <Skeleton height="2.25rem" />
    </div>
  {:else if status === 'unauthorized'}
    <p class="muted">Sign in to see your submissions.</p>
    <p>
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a href={signInHref}>Sign in</a>
    </p>
  {:else if status === 'error'}
    <p class="error" role="alert">Your submissions could not be loaded.</p>
    <button type="button" onclick={reload}>Try again</button>
  {:else if rows.length === 0}
    <div class="empty">
      <span class="empty-mark" aria-hidden="true">◌</span>
      <p>
        No submissions for this spell yet. Run your code to start a history.
      </p>
    </div>
  {:else}
    <ul class="rows">
      {#each rows as row (row.id)}
        <li>
          <span class="mode">{row.modeLabel}</span>
          <span class="verdict">{row.verdictLabel}</span>
          {#if row.counts}<span class="counts">{row.counts}</span>{/if}
          <span class="lang">{row.lang}</span>
          <time datetime={row.whenIso}>{row.when}</time>
        </li>
      {/each}
    </ul>
    {#if cursor}
      <button type="button" onclick={loadOlder} disabled={loadingMore}>
        Load older
      </button>
    {/if}
  {/if}
</section>

<style>
  .history {
    padding: 1rem;
    color: var(--text);
    font-family: var(--font-sans, Geist, sans-serif);
    font-size: 0.875rem;
  }
  h2 {
    font-size: 1rem;
    font-weight: 600;
    margin: 0 0 0.75rem;
  }
  .skeleton-rows {
    display: grid;
    gap: 0.5rem;
  }
  .rows {
    list-style: none;
    margin: 0 0 0.75rem;
    padding: 0;
    display: grid;
    gap: 0.375rem;
  }
  .rows li {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    padding: 0.4rem 0.5rem;
    background: var(--raised);
    border-radius: 0.375rem;
  }
  .counts,
  time {
    font-family: var(--font-mono, 'JetBrains Mono', monospace);
    color: var(--text-muted);
  }
  .empty {
    display: grid;
    justify-items: center;
    gap: 0.5rem;
    color: var(--text-muted);
    text-align: center;
  }
  .empty-mark {
    font-size: 2rem;
    color: var(--accent-moss-muted);
  }
  .error {
    color: var(--danger);
  }
  .muted {
    color: var(--text-muted);
  }
  button {
    font: inherit;
    font-weight: 600;
    color: var(--text);
    background: var(--raised);
    border: 1px solid var(--border-strong);
    border-radius: 0.375rem;
    padding: 0.35rem 0.9rem;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.55;
  }
  button:focus-visible,
  a:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  a {
    color: var(--accent-moss);
  }
</style>
