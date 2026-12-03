<script lang="ts">
  // Results tabs (workspace-v3 T44, T46). Test results, Console and Efficiency. The Console count is shown as
  // text. `forceTab` lets the outcome model select the Console tab for a compile error.
  import type { Snippet } from 'svelte';

  type TabId = 'tests' | 'console' | 'efficiency' | 'ghost';

  let {
    consoleCount = 0,
    forceTab = null,
    hasGhost = false,
    onSelect,
    tests,
    consoleBody,
    efficiency,
    ghost
  }: {
    consoleCount?: number;
    forceTab?: TabId | null;
    /** Shows the Ghost hunt tab. Only set once the run stream has a ghost search to show. */
    hasGhost?: boolean;
    /** Called after the learner picks a tab, so a forced tab can be asked for again. */
    onSelect?: () => void;
    tests: Snippet;
    consoleBody: Snippet;
    efficiency: Snippet;
    ghost?: Snippet;
  } = $props();

  const TABS = $derived<{ id: TabId; label: string }[]>([
    { id: 'tests', label: 'Test results' },
    { id: 'console', label: 'Console' },
    { id: 'efficiency', label: 'Efficiency' },
    ...(hasGhost ? [{ id: 'ghost' as const, label: 'Ghost hunt' }] : [])
  ]);

  let active = $state<TabId>('tests');
  let buttons = $state<HTMLButtonElement[]>([]);

  $effect(() => {
    if (forceTab) active = forceTab;
  });

  function select(id: TabId) {
    active = id;
    onSelect?.();
  }

  function onKeydown(event: KeyboardEvent) {
    const index = TABS.findIndex((tab) => tab.id === active);
    let next: number;
    if (event.key === 'ArrowRight') next = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft')
      next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    else return;
    event.preventDefault();
    select(TABS[next].id);
    buttons[next]?.focus();
  }
</script>

<div class="results-tabs">
  <div class="tabs" role="tablist" aria-label="Results" onkeydown={onKeydown}>
    {#each TABS as tab, i (tab.id)}
      <button
        bind:this={buttons[i]}
        type="button"
        role="tab"
        id="results-tab-{tab.id}"
        aria-controls="results-panel-{tab.id}"
        aria-selected={active === tab.id}
        tabindex={active === tab.id ? 0 : -1}
        onclick={() => select(tab.id)}
      >
        {tab.label}
        {#if tab.id === 'console' && consoleCount > 0}
          <span class="count">{consoleCount}</span>
        {/if}
      </button>
    {/each}
  </div>

  <div
    class="panel"
    role="tabpanel"
    id="results-panel-{active}"
    aria-labelledby="results-tab-{active}"
    tabindex="0"
  >
    {#if active === 'tests'}
      {@render tests()}
    {:else if active === 'console'}
      {@render consoleBody()}
    {:else if active === 'ghost' && ghost}
      {@render ghost()}
    {:else}
      {@render efficiency()}
    {/if}
  </div>
</div>

<style>
  .results-tabs {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    background: var(--surface);
  }
  .tabs {
    display: flex;
    gap: 0.25rem;
    padding: 0.4rem 0.5rem;
    border-bottom: 1px solid var(--border);
    background: var(--raised);
  }
  .tabs button {
    font: inherit;
    font-size: 0.8125rem;
    color: var(--text-muted);
    background: transparent;
    border: 0;
    border-bottom: 2px solid transparent;
    padding: 0.3rem 0.6rem;
    cursor: pointer;
  }
  .tabs button[aria-selected='true'] {
    color: var(--text);
    border-bottom-color: var(--accent-moss);
  }
  .count {
    margin-left: 0.3rem;
    font-family: var(--font-mono, 'JetBrains Mono', monospace);
    font-size: 0.75rem;
    color: var(--text-muted);
  }
  .tabs button:focus-visible,
  .panel:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .panel {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
</style>
