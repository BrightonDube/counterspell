<script lang="ts">
  import { resolve } from '$app/paths';
  // Recent submissions: active runs first, then judged rows (dashboard-grimoire-v3 T42 and T43,
  // requirements 13.4 to 13.7, 3.6, 3.7, 14.5). Each verdict pairs a colour with an icon and a word.
  import DashboardFamiliar from './DashboardFamiliar.svelte';
  import type { DashboardSubmission } from './types';

  interface Props {
    judged: DashboardSubmission[];
    active: DashboardSubmission[];
    userKey: string | null;
  }

  let { judged, active, userKey }: Props = $props();

  const VERDICT_WORDS: Record<string, string> = {
    accepted: 'Accepted',
    wrong_answer: 'Wrong answer',
    runtime_error: 'Runtime error',
    time_limit: 'Time limit',
    memory_limit: 'Memory limit',
    output_limit: 'Output limit',
    compile_error: 'Compile error'
  };

  const STATUS_WORDS: Record<string, string> = {
    queued: 'Queued',
    claimed: 'Running',
    compiling: 'Running',
    running: 'Running',
    ghost_hunting: 'Checking'
  };

  function verdictTone(verdict: string | null): 'pass' | 'fail' | 'neutral' {
    if (verdict === 'accepted') return 'pass';
    if (verdict === null) return 'neutral';
    return 'fail';
  }

  function verdictIcon(verdict: string | null): string {
    if (verdict === 'accepted') return 'check';
    if (verdict === 'time_limit') return 'hourglass';
    if (verdict === 'runtime_error' || verdict === 'output_limit')
      return 'bolt';
    if (verdict === 'memory_limit' || verdict === 'compile_error')
      return 'exclamation';
    return 'cross';
  }

  function titleOf(row: DashboardSubmission): string {
    return row.problem?.title ?? row.problemSlug;
  }

  function finishedText(row: DashboardSubmission): string {
    return (row.finishedAt ?? row.createdAt)
      .replace('T', ' ')
      .replace('Z', ' UTC');
  }

  const empty = $derived(judged.length === 0 && active.length === 0);
</script>

<section class="recent" aria-labelledby="recent-title">
  <h3 id="recent-title" class="title">Recent submissions</h3>

  {#if empty}
    <div class="empty">
      <div class="familiar-slot">
        <DashboardFamiliar latest={null} {userKey} compact />
      </div>
      <p>No runs yet. Open a spell and press Run.</p>
      <a href={resolve('/problems')} class:focus-candle={true}>
        Browse the Grimoire
      </a>
    </div>
  {:else}
    <ul class="rows">
      {#each active as row (row.id)}
        <li class="row active">
          <span class="row-title">{titleOf(row)}</span>
          <span class="meta">
            {row.lang} · {row.passed ?? 0}/{row.total ?? 0} tests
          </span>
          <span class="status">{STATUS_WORDS[row.status] ?? 'Running'}</span>
        </li>
      {/each}
      {#each judged as row (row.id)}
        <li class="row" data-tone={verdictTone(row.verdict)}>
          <span class="row-title">{titleOf(row)}</span>
          <span class="meta">
            {row.lang} · {row.passed ?? 0}/{row.total ?? 0} tests
          </span>
          <span class="verdict">
            <svg
              class="icon"
              viewBox="0 0 16 16"
              width="16"
              height="16"
              aria-hidden="true"
              focusable="false"
              data-icon={verdictIcon(row.verdict)}
            >
              <circle
                cx="8"
                cy="8"
                r="6"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              />
            </svg>
            {VERDICT_WORDS[row.verdict ?? ''] ?? 'Unknown'}
          </span>
          {#if row.ghostFound === true}
            <span class="ghost">ghost counterexample</span>
          {/if}
          <time class="when" datetime={row.finishedAt ?? row.createdAt}>
            {finishedText(row)}
          </time>
        </li>
      {/each}
    </ul>
    <a
      class="footer"
      href={resolve('/dashboard/submissions')}
      class:focus-candle={true}
    >
      All submissions
    </a>
  {/if}
</section>

<style>
  .recent {
    display: grid;
    gap: 8px;
  }
  .title {
    margin: 0;
    font:
      600 18px/26px 'Geist',
      system-ui,
      sans-serif;
    color: var(--text);
  }
  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 4px;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 4px 12px;
    min-height: 60px;
    padding: 8px 12px;
    background: var(--raised);
    border-radius: 6px;
  }
  .row[data-tone='pass'] .verdict {
    color: var(--success);
  }
  .row[data-tone='fail'] .verdict {
    color: var(--danger);
  }
  .row-title {
    font:
      500 15px/24px 'Geist',
      system-ui,
      sans-serif;
    color: var(--text);
  }
  .meta,
  .when,
  .ghost {
    font:
      400 13px/20px 'JetBrains Mono',
      ui-monospace,
      monospace;
    color: var(--text-muted);
  }
  .verdict {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font:
      500 13px/20px 'Geist',
      system-ui,
      sans-serif;
  }
  .status {
    font:
      500 13px/20px 'Geist',
      system-ui,
      sans-serif;
    color: var(--accent-candle);
  }
  .empty {
    display: grid;
    justify-items: start;
    gap: 8px;
    font:
      400 15px/24px 'Geist',
      system-ui,
      sans-serif;
    color: var(--text-muted);
  }
  .familiar-slot {
    width: 72px;
    height: 72px;
    overflow: hidden;
  }
  .footer {
    font:
      500 14px/22px 'Geist',
      system-ui,
      sans-serif;
  }
</style>
