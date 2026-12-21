<script lang="ts">
  // Ghost hunt tab (workspace-v3 T48). Shows the found ghost through the existing panels. A malformed ghost
  // is never shown: the tab prints one fixed line and no ghost values. "Run with this input" posts the stored
  // input as a custom run. The text never claims the input is the smallest possible.
  import GhostPanel from './GhostPanel.svelte';
  import AutopsyCard from './AutopsyCard.svelte';
  import { ghostInputText } from './ghost-card';
  import type { GhostView, ShrinkStepView } from '../ghost/types';

  let {
    status,
    ghost,
    ghostError = null,
    shrinkSteps = [],
    reducedMotion = false,
    onRunInput
  }: {
    status: string;
    ghost: GhostView | null;
    ghostError?: 'malformed' | null;
    shrinkSteps?: readonly ShrinkStepView[];
    reducedMotion?: boolean;
    onRunInput?: (input: string) => void;
  } = $props();

  const inputText = $derived(
    ghost && !ghostError ? ghostInputText(ghost.input) : null
  );
</script>

<div class="flex flex-col gap-3">
  {#if ghostError === 'malformed'}
    <p role="alert" class="text-sm text-danger">
      The ghost result was malformed and is not shown.
    </p>
  {:else}
    <GhostPanel {status} {ghost} {shrinkSteps} {reducedMotion} />
    <AutopsyCard {ghost} />
    {#if inputText !== null && onRunInput}
      <button
        type="button"
        class="min-h-11 self-start rounded border border-border-strong px-4 text-text"
        onclick={() => onRunInput(inputText)}
      >
        Run with this input
      </button>
    {/if}
  {/if}
</div>
