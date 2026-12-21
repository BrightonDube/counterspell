<script lang="ts">
  // Ghost Engine card (workspace-v3 T48, card only). States and sentences come from ghostCardModel. The ghost
  // input is plain text. A malformed ghost is never shown. The wraith floats only while searching and motion is on.
  import type { GhostCardModel } from './ghost-card';
  import Wraith from '../scene/Wraith.svelte';

  let {
    model,
    malformed = false,
    reducedMotion = false,
    onOpenHunt,
    onRunInput
  }: {
    model: GhostCardModel;
    malformed?: boolean;
    /** Under reduced motion the wraith stays still, even while searching. */
    reducedMotion?: boolean;
    onOpenHunt?: () => void;
    onRunInput?: (input: string) => void;
  } = $props();
</script>

<section class="ghost" data-state={model.state} aria-labelledby="ghost-title">
  <h3 id="ghost-title">{model.title}</h3>
  <div class="wraith-box">
    {#if model.wraith === 'pale-float' && !reducedMotion}
      <Wraith name="wraith-pale" />
    {:else}
      <img
        src="/art/creatures/wraith-pale.webp"
        alt=""
        aria-hidden="true"
        width="64"
        height="64"
        loading="lazy"
      />
    {/if}
  </div>

  {#if malformed}
    <p class="error" role="alert">
      The ghost result was malformed and is not shown.
    </p>
  {:else}
    <p class="text">{model.text}</p>
    {#if model.input !== null}
      <pre class="input">{model.input}</pre>
    {/if}
  {/if}

  {#if model.state === 'found' && !malformed}
    <div class="actions">
      {#if onOpenHunt}
        <button type="button" onclick={onOpenHunt}>
          Open the Ghost hunt tab
        </button>
      {/if}
      {#if onRunInput && model.input !== null}
        <button type="button" onclick={() => onRunInput(model.input ?? '')}>
          Run with this input
        </button>
      {/if}
    </div>
  {/if}
</section>

<style>
  .ghost {
    padding: 0.75rem;
    background: var(--raised);
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    color: var(--text);
    font-family: var(--font-sans, Geist, sans-serif);
    font-size: 0.875rem;
  }
  h3 {
    margin: 0 0 0.5rem;
    font-size: 0.9375rem;
    font-weight: 600;
  }
  .wraith-box {
    display: flex;
    justify-content: center;
    min-height: 64px;
  }
  .text {
    margin: 0.4rem 0;
    color: var(--text-muted);
  }
  .input {
    margin: 0;
    padding: 0.5rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    font-family: var(--font-mono, 'JetBrains Mono', monospace);
    font-size: 0.8125rem;
    white-space: pre-wrap;
  }
  .error {
    color: var(--danger);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-top: 0.5rem;
  }
  button {
    font: inherit;
    font-weight: 600;
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--border-strong);
    border-radius: 0.375rem;
    padding: 0.3rem 0.7rem;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
</style>
