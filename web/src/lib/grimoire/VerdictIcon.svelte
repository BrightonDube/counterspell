<script lang="ts">
  // Verdict icon for run states (workspace-v3 T28). Inline SVG, currentColor, so the parent sets the colour.
  // When the label is visible text next to the icon, the icon is decorative; otherwise it carries its own name.
  import { verdictIcon, type VerdictKind } from './verdict-icon';

  let {
    kind,
    labelVisible = false
  }: { kind: VerdictKind; labelVisible?: boolean } = $props();

  const model = $derived(verdictIcon(kind));
</script>

<svg
  class="verdict-icon"
  width="16"
  height="16"
  viewBox="0 0 16 16"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  role={labelVisible ? undefined : 'img'}
  aria-label={labelVisible ? undefined : model.name}
  aria-hidden={labelVisible ? 'true' : undefined}
  focusable="false"
  data-shape={model.shape}
>
  {#if model.shape === 'check'}
    <path d="M3 8.5 6.5 12 13 4.5" />
  {:else if model.shape === 'cross'}
    <path d="M4 4l8 8M12 4l-8 8" />
  {:else if model.shape === 'dot-ring'}
    <circle cx="8" cy="8" r="6" />
    <circle cx="8" cy="8" r="2" fill="currentColor" stroke="none" />
  {:else if model.shape === 'ring'}
    <circle cx="8" cy="8" r="5.5" />
  {:else if model.shape === 'wraith'}
    <path d="M4 14V7.5a4 4 0 0 1 8 0V14l-1.5-1.5L8 14l-2.5-1.5L4 14z" />
  {:else}
    <rect
      x="4"
      y="4"
      width="8"
      height="8"
      rx="1"
      fill="currentColor"
      stroke="none"
    />
  {/if}
</svg>

<style>
  .verdict-icon {
    display: inline-block;
    flex: none;
    vertical-align: middle;
  }
</style>
