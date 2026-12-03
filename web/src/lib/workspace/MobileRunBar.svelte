<script lang="ts">
  // Mobile run bar (workspace-v3 T54). Fixed to the bottom below 768 px, with safe-area padding and targets of at
  // least 44 px. It uses the same run gate as the toolbar, so a closed gate disables both buttons.
  import type { RunGate } from './run-gate';

  let {
    gate,
    onRun,
    onSubmit
  }: {
    gate: RunGate;
    onRun: () => void;
    onSubmit: () => void;
  } = $props();
</script>

<div class="mobile-run-bar" role="group" aria-label="Run">
  <button
    type="button"
    class="run min-h-11 min-w-11"
    disabled={!gate.enabled}
    onclick={onRun}
  >
    Run
  </button>
  <button
    type="button"
    class="submit min-h-11 min-w-11"
    disabled={!gate.enabled}
    onclick={onSubmit}
  >
    Submit
  </button>
  {#if gate.reason}
    <p class="reason" role="status">{gate.reason}</p>
  {/if}
</div>

<style>
  .mobile-run-bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 10;
    display: none;
    flex-wrap: wrap;
    gap: 0.5rem;
    padding: 12px 12px max(12px, env(safe-area-inset-bottom));
    background: var(--surface);
    border-top: 1px solid var(--border);
  }
  button {
    flex: 1;
    min-height: 44px;
    min-width: 44px;
    font: inherit;
    font-weight: 600;
    color: var(--text);
    background: var(--raised);
    border: 1px solid var(--border-strong);
    border-radius: 0.375rem;
    cursor: pointer;
  }
  .submit {
    background: var(--accent-candle);
    color: var(--bg);
    border-color: var(--accent-candle);
  }
  button:disabled {
    opacity: 0.5;
  }
  button:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .reason {
    flex-basis: 100%;
    margin: 0;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }
  @media (max-width: 767px) {
    .mobile-run-bar {
      display: flex;
    }
  }
</style>
