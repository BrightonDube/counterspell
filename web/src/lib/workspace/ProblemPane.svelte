<script lang="ts">
  // Problem pane (workspace-v3 T38): Spell, Hints and Submissions tabs. A WAI-ARIA tablist with one tab
  // stop, arrow keys, Home and End. Only the selected panel is mounted.
  import type { Snippet } from 'svelte';
  import type { ProblemDetail } from '../api/types';
  import SpellTab from './SpellTab.svelte';

  type TabId = 'spell' | 'hints' | 'submissions';

  let {
    problem,
    hints,
    submissions,
    initial = 'spell'
  }: {
    problem: ProblemDetail;
    hints: Snippet;
    submissions: Snippet;
    initial?: TabId;
  } = $props();

  const TABS: { id: TabId; label: string }[] = [
    { id: 'spell', label: 'Spell' },
    { id: 'hints', label: 'Hints' },
    { id: 'submissions', label: 'Submissions' }
  ];

  // The initial tab is read once on mount; later changes to `initial` do not move the selection.
  // svelte-ignore state_referenced_locally
  let active = $state<TabId>(initial);
  let buttons: HTMLButtonElement[] = [];

  function select(id: TabId, focus = false) {
    active = id;
    if (focus) {
      const index = TABS.findIndex((tab) => tab.id === id);
      buttons[index]?.focus();
    }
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
    select(TABS[next].id, true);
  }
</script>

<div class="pane">
  <div
    class="tabs"
    role="tablist"
    aria-label="Problem"
    tabindex="-1"
    onkeydown={onKeydown}
  >
    {#each TABS as tab, i (tab.id)}
      <button
        bind:this={buttons[i]}
        type="button"
        role="tab"
        id="tab-{tab.id}"
        aria-controls="panel-{tab.id}"
        aria-selected={active === tab.id}
        tabindex={active === tab.id ? 0 : -1}
        onclick={() => select(tab.id)}
      >
        {tab.label}
      </button>
    {/each}
  </div>

  <div
    class="panel"
    role="tabpanel"
    id="panel-{active}"
    aria-labelledby="tab-{active}"
    tabindex="0"
  >
    {#if active === 'spell'}
      <SpellTab {problem} />
    {:else if active === 'hints'}
      {@render hints()}
    {:else}
      {@render submissions()}
    {/if}
  </div>
</div>

<style>
  .pane {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    background: var(--surface);
  }
  .tabs {
    display: flex;
    gap: 0.25rem;
    padding: 0.5rem;
    border-bottom: 1px solid var(--border);
    background: var(--raised);
  }
  .tabs button {
    font: inherit;
    font-size: 0.875rem;
    color: var(--text-muted);
    background: transparent;
    border: 0;
    border-bottom: 2px solid transparent;
    padding: 0.35rem 0.6rem;
    cursor: pointer;
  }
  .tabs button[aria-selected='true'] {
    color: var(--text);
    border-bottom-color: var(--accent-moss);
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
