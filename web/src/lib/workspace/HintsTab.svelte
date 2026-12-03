<script lang="ts">
  // Hints tab (workspace-v3 T40). A presentational view of the hint ladder. The parent owns the requests
  // (hint-ladder.ts and api/hints.ts). Hints are plain text. Rungs already shown stay visible on error.
  import Skeleton from '../shared/Skeleton.svelte';

  export type HintsStatus =
    'locked' | 'loading' | 'ready' | 'error' | 'unauthorized';

  let {
    status,
    revealed,
    nextRung,
    pending = false,
    signInHref,
    onNext
  }: {
    status: HintsStatus;
    revealed: { rung: number; text: string }[];
    nextRung: number | null;
    pending?: boolean;
    signInHref: string;
    onNext: () => void;
  } = $props();

  const allRevealed = $derived(status === 'ready' && nextRung === null);
</script>

<section class="hints" aria-labelledby="hints-heading">
  <h2 id="hints-heading">Hints</h2>

  {#if status === 'locked'}
    <p class="muted">Run or submit once to unlock hints.</p>
  {:else if status === 'unauthorized'}
    <p class="muted">Sign in to see hints for this spell.</p>
    <p>
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a href={signInHref}>Sign in</a>
    </p>
  {:else}
    {#if revealed.length > 0}
      <ol class="ladder">
        {#each revealed as hint (hint.rung)}
          <li>
            <span class="rung">Hint {hint.rung}</span>
            <p>{hint.text}</p>
          </li>
        {/each}
      </ol>
    {/if}

    {#if status === 'loading'}
      <div class="loading" aria-live="polite">
        <Skeleton height="1.25rem" />
      </div>
    {:else if status === 'error'}
      <p class="error" role="alert">
        This hint could not be loaded. Try again.
      </p>
      <button type="button" onclick={onNext} disabled={pending}>
        Try again
      </button>
    {:else if allRevealed}
      <p class="muted">Every hint for this spell is revealed.</p>
    {:else if nextRung !== null}
      <button type="button" onclick={onNext} disabled={pending}>
        Reveal hint {nextRung}
      </button>
    {/if}
  {/if}
</section>

<style>
  .hints {
    padding: 1rem;
    color: var(--text);
    font-family: var(--font-sans, Geist, sans-serif);
    font-size: 0.9375rem;
  }
  h2 {
    font-size: 1rem;
    font-weight: 600;
    margin: 0 0 0.75rem;
  }
  .ladder {
    list-style: none;
    padding: 0;
    margin: 0 0 1rem;
    display: grid;
    gap: 0.75rem;
  }
  .ladder li {
    border-left: 2px solid var(--accent-moss-muted);
    padding-left: 0.75rem;
  }
  .ladder p {
    margin: 0.25rem 0 0;
    white-space: pre-wrap;
  }
  .rung {
    font-size: 0.75rem;
    color: var(--text-muted);
  }
  .muted {
    color: var(--text-muted);
  }
  .error {
    color: var(--danger);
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
    cursor: not-allowed;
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
