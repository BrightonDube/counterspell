<script lang="ts">
  // dashboard-grimoire-v3 T58: one removable chip per active filter, and a "Clear all" control (Requirements 17.3,
  // 17.4). The chip labels and remove names come from the filter model, so the text always matches the results.
  import type { ChipKey, FilterChip } from './filters';

  let {
    chips,
    onRemove,
    onClearAll
  }: {
    chips: FilterChip[];
    onRemove: (key: ChipKey) => void;
    onClearAll: () => void;
  } = $props();
</script>

{#if chips.length > 0}
  <ul class="chips" aria-label="Active filters">
    {#each chips as chip (chip.key)}
      <li class="chip">
        <span>{chip.label}</span>
        <button
          type="button"
          class="chip-remove focus-candle"
          aria-label={chip.removeLabel}
          onclick={() => onRemove(chip.key)}
        >
          ×
        </button>
      </li>
    {/each}
    <li>
      <button type="button" class="clear-all focus-candle" onclick={onClearAll}>
        Clear all
      </button>
    </li>
  </ul>
{/if}

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    min-height: 32px;
    padding: 0.25rem 0.25rem 0.25rem 0.75rem;
    border-radius: 999px;
    border: 1px solid var(--accent-moss-muted);
    background: var(--accent-moss-deep);
    color: var(--text);
    font-size: 0.8125rem;
  }

  .chip-remove {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 999px;
    color: var(--text-muted);
    font-size: 1rem;
  }

  .clear-all {
    min-height: 44px;
    padding: 0 0.5rem;
    font-size: 0.8125rem;
    color: var(--accent-candle);
  }
</style>
