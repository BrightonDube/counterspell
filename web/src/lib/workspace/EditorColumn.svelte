<script lang="ts">
  // Editor column (workspace-v3 T42, T47). Shows the skeleton while Monaco loads, the editor when it is ready, and a
  // failure box with Try again when it fails. The draft lives in draft-store.ts, outside this component, so a
  // failure never clears the learner's code. T47 adds request failure boxes (network, 429 countdown, 401, and a
  // result that could not be loaded). Every failure box uses role="alert".
  import type { Snippet } from 'svelte';
  import EditorSkeleton from './EditorSkeleton.svelte';

  export type RequestFailure =
    'network' | 'rate-limited' | 'unauthorized' | 'result';

  const FALLBACK_WAIT_SECONDS = 30;

  let {
    state: columnState,
    saveStatus = '',
    onRetry,
    editor,
    requestFailure = null,
    retryAfterSeconds = null,
    onRequestRetry = () => {},
    onReload = () => {},
    signInHref = '/login'
  }: {
    state: 'loading' | 'ready' | 'failed';
    saveStatus?: string;
    onRetry: () => void;
    editor: Snippet;
    requestFailure?: RequestFailure | null;
    retryAfterSeconds?: number | null;
    onRequestRetry?: () => void;
    onReload?: () => void;
    signInHref?: string;
  } = $props();

  // Seconds left before a 429 retry is allowed. Only a timer while the rate-limited box is showing.
  let remaining = $state(0);
  let hasFallback = $state(false);

  $effect(() => {
    if (requestFailure !== 'rate-limited') return;
    hasFallback = retryAfterSeconds === null;
    remaining = retryAfterSeconds ?? FALLBACK_WAIT_SECONDS;
    const id = setInterval(() => {
      remaining = Math.max(0, remaining - 1);
      if (remaining === 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  });
</script>

<div class="editor-column">
  {#if columnState === 'loading'}
    <EditorSkeleton />
  {:else if columnState === 'failed'}
    <div class="failed" role="alert">
      <p>The editor could not load.</p>
      <p class="note">Your code is still saved in this browser.</p>
      <button type="button" onclick={onRetry}>Try again</button>
    </div>
  {:else}
    {@render editor()}
  {/if}

  {#if requestFailure === 'network'}
    <div class="failed" role="alert">
      <p>Your run could not be sent. Check your connection.</p>
      <p class="note">Your code is still in the editor.</p>
      <button type="button" onclick={onRequestRetry}>Try again</button>
    </div>
  {:else if requestFailure === 'rate-limited'}
    <div class="failed" role="alert">
      {#if hasFallback}
        <p>Too many runs. Try again in about {FALLBACK_WAIT_SECONDS} s.</p>
      {:else}
        <p>Too many runs. Try again in {remaining} s.</p>
      {/if}
      <button type="button" onclick={onRequestRetry} disabled={remaining > 0}>
        Try again
      </button>
    </div>
  {:else if requestFailure === 'unauthorized'}
    <div class="failed" role="alert">
      <p>Sign in to run your code.</p>
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a href={signInHref}>Sign in</a>
    </div>
  {:else if requestFailure === 'result'}
    <div class="failed" role="alert">
      <p>The result could not be loaded.</p>
      <button type="button" onclick={onReload}>Reload result</button>
    </div>
  {/if}

  <p class="status" aria-live="polite">{saveStatus}</p>
  <p id="editor-shortcuts" class="shortcut">
    Press Ctrl+M to move focus out of the editor.
  </p>
</div>

<style>
  .editor-column {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    gap: 0.4rem;
    background: var(--bg);
    color: var(--text);
    font-family: var(--font-sans, Geist, sans-serif);
    font-size: 0.8125rem;
  }
  .failed {
    display: grid;
    gap: 0.4rem;
    justify-items: start;
    padding: 1rem;
    border: 1px solid var(--danger);
    background: var(--danger-bg);
    border-radius: 0.5rem;
  }
  .failed p {
    margin: 0;
  }
  .failed a {
    color: var(--text);
    font-weight: 600;
  }
  .note,
  .status,
  .shortcut {
    color: var(--text-muted);
    margin: 0;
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
    opacity: 0.5;
    cursor: not-allowed;
  }
  button:focus-visible,
  .failed a:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
</style>
