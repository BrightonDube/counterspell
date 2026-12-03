<script lang="ts">
  // Test results (workspace-v3 T44, T45). The outcome strip comes from outcomeModel. Rows come from resultRows.
  // Each verdict has a word and an icon, so colour is never the only signal. Hidden rows show no detail.
  import VerdictIcon from '../grimoire/VerdictIcon.svelte';
  import Skeleton from '../shared/Skeleton.svelte';
  import {
    EMPTY_TEXT,
    type ResultRowsModel,
    type VerdictKind
  } from './result-rows';
  import type { OutcomeModel } from './outcome';

  let {
    model,
    outcome = null,
    onRunAgain
  }: {
    model: ResultRowsModel;
    outcome?: OutcomeModel | null;
    onRunAgain?: () => void;
  } = $props();

  const VERDICT_WORD: Record<VerdictKind, string> = {
    pass: 'PASSED',
    fail: 'FAILED',
    running: 'RUNNING',
    queued: 'QUEUED'
  };

  function wordFor(kind: VerdictKind | null): string {
    return kind ? VERDICT_WORD[kind] : 'QUEUED';
  }
</script>

<div class="results">
  {#if outcome}
    <div class="outcome" role="status">
      <span class="outcome-icon">
        <VerdictIcon kind={outcome.icon} labelVisible />
      </span>
      <div>
        <p class="heading">{outcome.heading}</p>
        {#if outcome.passedLine}<p class="line">{outcome.passedLine}</p>{/if}
        {#if outcome.failingOrdinals.length > 0}
          <p class="line">
            Failing tests: {outcome.failingOrdinals.join(', ')}
          </p>
        {/if}
        {#if outcome.message}<p class="line">{outcome.message}</p>{/if}
        {#if outcome.note}<p class="note">{outcome.note}</p>{/if}
        {#if outcome.runAgain && onRunAgain}
          <button type="button" onclick={onRunAgain}>Run again</button>
        {/if}
      </div>
    </div>
  {/if}

  {#if model.kind === 'previous' && model.previousLabel}
    <p class="previous">{model.previousLabel}</p>
  {/if}

  {#if model.kind === 'empty'}
    <p class="empty">{EMPTY_TEXT}</p>
  {:else}
    {#if model.summary}<p class="summary">{model.summary}</p>{/if}
    <ul class="rows">
      {#each model.rows as row (row.ordinal)}
        <li class="row" data-state={row.state}>
          <span class="verdict">
            <VerdictIcon kind={row.verdict ?? 'queued'} labelVisible />
            <span class="word">{wordFor(row.verdict)}</span>
          </span>
          <span class="label">{row.label}</span>
          {#if row.state === 'running'}
            <span class="bar"><Skeleton height="0.5rem" /></span>
          {:else if row.time}
            <span class="time">{row.time}</span>
          {/if}
          {#if row.sample && row.verdict === 'fail'}
            <dl class="detail">
              <dt>Input</dt>
              <dd><pre>{row.sample.input}</pre></dd>
              <dt>Expected</dt>
              <dd><pre>{row.sample.expected}</pre></dd>
              <dt>Got</dt>
              <dd><pre>{row.sample.got}</pre></dd>
              {#if row.sample.stderr}
                <dt>Error output</dt>
                <dd><pre>{row.sample.stderr}</pre></dd>
              {/if}
              {#if row.sample.truncated}
                <dd class="note">Output truncated to the display limit.</dd>
              {/if}
            </dl>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .results {
    padding: 0.75rem;
    color: var(--text);
    font-family: var(--font-sans, Geist, sans-serif);
    font-size: 0.875rem;
  }
  .outcome {
    display: flex;
    gap: 0.6rem;
    padding: 0.6rem;
    border-radius: 0.375rem;
    background: var(--raised);
    margin-bottom: 0.75rem;
  }
  .outcome-icon {
    color: var(--accent-moss);
  }
  .heading {
    margin: 0;
    font-weight: 600;
  }
  .line,
  .summary,
  .previous,
  .empty,
  .note {
    margin: 0.2rem 0;
    color: var(--text-muted);
  }
  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.35rem;
  }
  .row {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.25rem 0.5rem;
    align-items: center;
    padding: 0.4rem 0.5rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 0.375rem;
  }
  .verdict {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.04em;
  }
  .label,
  .time {
    font-family: var(--font-mono, 'JetBrains Mono', monospace);
    font-size: 0.8125rem;
  }
  .time {
    color: var(--text-muted);
  }
  .bar {
    grid-column: 2 / 4;
  }
  .detail {
    grid-column: 1 / 4;
    margin: 0;
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.2rem 0.5rem;
  }
  .detail dt {
    color: var(--text-muted);
  }
  .detail dd {
    margin: 0;
  }
  pre {
    margin: 0;
    font-family: var(--font-mono, 'JetBrains Mono', monospace);
    font-size: 0.8125rem;
    white-space: pre-wrap;
    word-break: break-word;
  }
  button {
    font: inherit;
    font-weight: 600;
    color: var(--text);
    background: var(--raised);
    border: 1px solid var(--border-strong);
    border-radius: 0.375rem;
    padding: 0.3rem 0.8rem;
    margin-top: 0.4rem;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
</style>
