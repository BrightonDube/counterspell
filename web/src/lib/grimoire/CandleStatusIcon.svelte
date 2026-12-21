<script lang="ts">
  // dashboard-grimoire-v3 T53-T54: a candle that shows a learner's progress on one problem (Requirements 16.1-16.5).
  // Three shapes share one candle body: unlit (not attempted), smouldering (attempted), lit (solved). Nothing here
  // looks like a lock, keyhole, chain or tombstone. The tooltip opens on hover, and when the enclosing row takes focus.
  import { onMount } from 'svelte';
  import type { SolveStatus } from '../catalogue/types';
  import { statusIcon } from './status-icon';

  let { status }: { status: SolveStatus | null } = $props();

  const icon = $derived(statusIcon(status));
  const tooltipId = $props.id();
  let host = $state<HTMLElement | undefined>();
  let hovered = $state(false);
  let focused = $state(false);
  const open = $derived(hovered || focused);

  onMount(() => {
    const row = host?.closest('a, [data-row]');
    if (!row) return;
    const onFocusIn = () => (focused = true);
    const onFocusOut = () => (focused = false);
    row.addEventListener('focusin', onFocusIn);
    row.addEventListener('focusout', onFocusOut);
    return () => {
      row.removeEventListener('focusin', onFocusIn);
      row.removeEventListener('focusout', onFocusOut);
    };
  });
</script>

<span
  bind:this={host}
  class="candle-icon"
  role="presentation"
  data-kind={icon.kind}
  onpointerenter={() => (hovered = true)}
  onpointerleave={() => (hovered = false)}
>
  <svg
    class="candle-svg"
    viewBox="0 0 20 20"
    width="20"
    height="20"
    role="img"
    aria-label={icon.label}
    aria-describedby={open ? tooltipId : undefined}
  >
    <!-- Shared candle body: a narrow vertical stick with a wick. -->
    <rect
      data-shape="stick"
      x="8.5"
      y="8"
      width="3"
      height="10"
      rx="0.5"
      fill={icon.kind === 'unattempted'
        ? 'var(--text-subtle)'
        : 'var(--text-muted)'}
    />
    <line
      data-shape="wick"
      x1="10"
      y1="7"
      x2="10"
      y2="8"
      stroke="var(--text-subtle)"
      stroke-width="0.8"
    />
    {#if icon.kind === 'attempted'}
      <!-- A curled smoke wisp above the wick. -->
      <path
        data-shape="wisp"
        d="M10 6 C 8.8 4.8, 11.2 3.8, 10 2.2"
        fill="none"
        stroke="var(--accent-candle)"
        stroke-width="1"
        stroke-linecap="round"
      />
    {/if}
    {#if icon.kind === 'solved'}
      <!-- A teardrop flame in the success colour, with a warm core. -->
      <path
        data-shape="flame"
        class="candle-flame"
        d="M10 1.2 C 12.2 3.4, 12.6 5.2, 10 7 C 7.4 5.2, 7.8 3.4, 10 1.2 Z"
        fill="var(--success)"
      />
      <ellipse
        data-shape="core"
        cx="10"
        cy="5.2"
        rx="0.8"
        ry="1.4"
        fill="var(--accent-candle-glow)"
      />
    {/if}
  </svg>
  {#if open}
    <span id={tooltipId} role="tooltip" class="candle-tooltip">
      {icon.label}
    </span>
  {/if}
</span>

<style>
  .candle-icon {
    position: relative;
    display: inline-flex;
    flex-shrink: 0;
  }

  .candle-tooltip {
    position: absolute;
    bottom: calc(100% + 6px);
    left: 50%;
    transform: translateX(-50%);
    white-space: nowrap;
    padding: 0.25rem 0.5rem;
    border-radius: 0.375rem;
    background: var(--raised);
    border: 1px solid var(--border-strong);
    color: var(--text);
    font-size: 0.75rem;
    line-height: 1rem;
    z-index: 10;
  }
</style>
