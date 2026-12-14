<script lang="ts">
  import { resolve } from '$app/paths';
  // Workspace toolbar (workspace-v3 T37): breadcrumb, language picker and Run and Submit behind the run gate.
  // The buttons and the keyboard shortcuts share one check, so a closed gate ignores both.
  import type { LanguageSummary } from '../api/types';
  import type { RunGate } from './run-gate';

  let {
    trackName,
    title,
    languages,
    language,
    gate,
    onLanguage,
    onRun,
    onSubmit
  }: {
    trackName: string;
    title: string;
    languages: LanguageSummary[];
    language: string;
    gate: RunGate;
    onLanguage: (id: string) => void;
    onRun: () => void;
    onSubmit: () => void;
  } = $props();

  function shortcut(event: KeyboardEvent) {
    if (!gate.enabled || !event.ctrlKey || event.key !== 'Enter') return;
    event.preventDefault();
    if (event.shiftKey) onSubmit();
    else onRun();
  }
</script>

<svelte:window onkeydown={shortcut} />

<div class="toolbar">
  <nav aria-label="Breadcrumb">
    <ol class="crumbs">
      <li><a href={resolve('/problems')}>Grimoire</a></li>
      <li class="sep" aria-hidden="true">›</li>
      <li>{trackName}</li>
      <li class="sep" aria-hidden="true">›</li>
      <li aria-current="page">{title}</li>
    </ol>
  </nav>

  <div class="actions">
    <label class="lang">
      <span class="visually-hidden">Language</span>
      <select
        value={language}
        onchange={(event) => onLanguage(event.currentTarget.value)}
      >
        {#each languages as lang (lang.id)}
          <option value={lang.id}>{lang.displayName}</option>
        {/each}
      </select>
    </label>
    <button
      type="button"
      class="run"
      disabled={!gate.enabled}
      aria-keyshortcuts="Control+Enter"
      onclick={onRun}
    >
      Run
    </button>
    <button
      type="button"
      class="submit"
      disabled={!gate.enabled}
      aria-keyshortcuts="Control+Shift+Enter"
      onclick={onSubmit}
    >
      Submit
    </button>
  </div>

  {#if gate.reason}
    <p class="gate-reason" role="status">{gate.reason}</p>
  {/if}
</div>

<style>
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1rem;
    padding: 0.5rem 0.75rem;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    color: var(--text);
    font-family: var(--font-sans, Geist, sans-serif);
  }
  .crumbs {
    display: flex;
    gap: 0.4rem;
    list-style: none;
    margin: 0;
    padding: 0;
    font-size: 0.875rem;
    color: var(--text-muted);
  }
  .crumbs a {
    color: var(--accent-moss);
  }
  .sep {
    color: var(--text-subtle);
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  select {
    background: var(--raised);
    color: var(--text);
    border: 1px solid var(--border-strong);
    border-radius: 0.375rem;
    padding: 0.3rem 0.5rem;
  }
  button {
    font: inherit;
    font-weight: 600;
    border-radius: 0.375rem;
    padding: 0.35rem 0.9rem;
    cursor: pointer;
    border: 1px solid var(--border-strong);
    background: var(--raised);
    color: var(--text);
  }
  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .submit {
    background: var(--accent-candle);
    color: var(--bg);
    border-color: var(--accent-candle);
  }
  button:focus-visible,
  select:focus-visible,
  a:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .gate-reason {
    flex-basis: 100%;
    margin: 0;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
</style>
