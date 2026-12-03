<script lang="ts">
  // Art band (workspace-v3 T39): the foot scene under the problem pane with a neutral pumpkin and the
  // "Reveal a hint" control. The control unlocks after a finished run. A failed image never blocks it.
  import SceneStage from '../scene/SceneStage.svelte';

  const PUMPKIN_SRC = '/art/familiar/jack-o-lantern-orange-192.webp';

  let {
    hintsUnlocked,
    onRevealHint
  }: {
    hintsUnlocked: boolean;
    onRevealHint: () => void;
  } = $props();

  let imageFailed = $state(false);
</script>

<div class="band">
  <div class="scene" aria-hidden="true">
    <SceneStage variant="foot" />
  </div>

  {#if imageFailed}
    <span class="pumpkin-fallback" aria-hidden="true"></span>
  {:else}
    <img
      class="pumpkin"
      src={PUMPKIN_SRC}
      width="96"
      height="96"
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      onerror={() => (imageFailed = true)}
    />
  {/if}

  <div class="reveal">
    <button
      type="button"
      disabled={!hintsUnlocked}
      aria-describedby="reveal-note"
      onclick={onRevealHint}
    >
      Reveal a hint
    </button>
    <p id="reveal-note" class="note">
      {hintsUnlocked
        ? 'Opens the Hints tab with the first hint.'
        : 'Run or submit once to unlock hints'}
    </p>
  </div>
</div>

<style>
  .band {
    position: relative;
    overflow: hidden;
    background: var(--surface);
    border-top: 1px solid var(--border);
    padding: 0.75rem;
    font-family: var(--font-sans, Geist, sans-serif);
  }
  .scene {
    position: absolute;
    inset: 0;
    /* Fades the scene into the opaque pane above it. */
    -webkit-mask-image: linear-gradient(to bottom, transparent, black 40%);
    mask-image: linear-gradient(to bottom, transparent, black 40%);
    pointer-events: none;
  }
  .pumpkin,
  .pumpkin-fallback {
    position: relative;
    display: block;
    width: 96px;
    height: 96px;
    margin: 0 auto;
  }
  .pumpkin-fallback {
    border-radius: 50%;
    background: var(--raised);
  }
  .reveal {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
    margin-top: 0.5rem;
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
  button:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .note {
    margin: 0;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }
</style>
