<script lang="ts">
  import { resolve } from '$app/paths';
  // The error state for the problem workspace (workspace-v3 T34, Requirements 7.2 to 7.4). A missing problem gets
  // a fixed line and a way back to the list. Any other failure shows plain text and a retry button. The message is
  // rendered as text, never as HTML.
  let {
    message = '',
    notFound = false,
    onretry
  }: {
    message?: string;
    notFound?: boolean;
    onretry?: () => void;
  } = $props();
</script>

<div role="alert" class="workspace-error">
  {#if notFound}
    <p class="text-base text-text">This spell is not in the Grimoire.</p>
    <a class="text-sm text-accent-moss underline" href={resolve('/problems')}>
      Back to the problem list
    </a>
  {:else}
    <p class="text-base text-text">{message}</p>
    <button type="button" class="retry" onclick={() => onretry?.()}>
      Try again
    </button>
  {/if}
</div>

<style>
  .workspace-error {
    display: grid;
    justify-items: start;
    gap: 0.75rem;
    padding: 1.5rem;
  }

  .retry {
    border: 2px solid transparent;
    border-radius: 0.5rem;
    padding: 0.5rem 1rem;
    background: var(--accent-candle);
    color: var(--bg);
    font-weight: 600;
  }

  .retry:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
</style>
