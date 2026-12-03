<script lang="ts">
  // Familiar rail panel (workspace-v3 T49). A heading, Mute and Hide with aria-pressed, the honest description,
  // and the "How does it judge me?" disclosure. The scene, the Familiar still and the meter go in `children`.
  import type { Snippet } from 'svelte';
  import type { SpeechResult } from '../api/familiar';
  import Skeleton from '../shared/Skeleton.svelte';
  import SpeechBubble from './bubble/SpeechBubble.svelte';

  // Speech states (workspace-v3 T52): the invitation before a finished run, a skeleton while a request is in
  // flight, then the bubble. A failed request shows the fixed line that the API layer provides.
  let {
    muted = false,
    hidden = false,
    onMute,
    onHide,
    children,
    runFinished = false,
    speechPending = false,
    speech = null
  }: {
    muted?: boolean;
    hidden?: boolean;
    onMute: () => void;
    onHide: () => void;
    children?: Snippet;
    runFinished?: boolean;
    speechPending?: boolean;
    speech?: SpeechResult | null;
  } = $props();
</script>

<section class="rail" aria-labelledby="familiar-rail-title">
  <header>
    <h2 id="familiar-rail-title">Familiar</h2>
    <div class="controls">
      <button type="button" aria-pressed={muted} onclick={onMute}>Mute</button>
      <button type="button" aria-pressed={hidden} onclick={onHide}>Hide</button>
    </div>
  </header>

  <p class="description">Judges your measured runtime, not your style.</p>

  <details>
    <summary>How does it judge me?</summary>
    <p>
      It times your correct solution at a few input sizes and reports what it
      measured, with a confidence level. A low-confidence reading never lowers
      the mood by more than one step. It never says a solution is the best
      possible.
    </p>
  </details>

  {#if children}
    {@render children()}
  {/if}

  <div class="speech">
    {#if speechPending}
      <Skeleton height="1rem" width="80%" />
    {:else if speech}
      <SpeechBubble {speech} />
    {:else if !runFinished}
      <p class="invite">Run your code and I'll judge how it scales.</p>
    {/if}
  </div>
</section>

<style>
  .rail {
    display: grid;
    gap: 0.6rem;
    padding: 0.75rem;
    background: var(--surface);
    color: var(--text);
    font-family: var(--font-sans, Geist, sans-serif);
    font-size: 0.875rem;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  h2 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
  }
  .controls {
    display: flex;
    gap: 0.35rem;
  }
  button {
    font: inherit;
    font-size: 0.8125rem;
    color: var(--text);
    background: var(--raised);
    border: 1px solid var(--border-strong);
    border-radius: 0.375rem;
    padding: 0.3rem 0.6rem;
    min-height: 44px;
    min-width: 44px;
    cursor: pointer;
  }
  button[aria-pressed='true'] {
    border-color: var(--accent-candle);
  }
  button:focus-visible,
  summary:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .description,
  details p {
    margin: 0;
    color: var(--text-muted);
  }
  .speech {
    min-width: 0;
    max-width: 100%;
    overflow-wrap: anywhere;
  }
  .invite {
    margin: 0;
    color: var(--text-muted);
  }
  summary {
    cursor: pointer;
    color: var(--accent-moss);
  }
</style>
