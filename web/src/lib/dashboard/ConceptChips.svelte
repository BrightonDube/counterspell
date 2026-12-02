<script lang="ts">
  import { resolve } from '$app/paths';
  // Weak concepts as chips that open the Grimoire filtered to the concept (dashboard-grimoire-v3 T41,
  // requirements 13.2, 13.3, 13.9). The list is omitted when the learner has no weak concepts.
  import type { WeakConcept } from './types';

  interface Props {
    weakConcepts: WeakConcept[];
  }

  let { weakConcepts }: Props = $props();
</script>

{#if weakConcepts.length > 0}
  <section class="concepts" aria-labelledby="weak-concepts-title">
    <h3 id="weak-concepts-title" class="title">Weak concepts</h3>
    <ul class="chips">
      {#each weakConcepts as concept (concept.slug)}
        <li>
          <a
            class="chip"
            href={resolve(`/problems?concept=${encodeURIComponent(concept.slug)}`)}
            aria-label="{concept.name}, {concept.failureCount} failed attempts, open in Grimoire"
           class:focus-candle={true}>
            <span class="name">{concept.name}</span>
            <span class="count">{concept.failureCount}</span>
          </a>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .concepts { display: grid; gap: 8px; }
  .title { margin: 0; font: 600 18px/26px 'Geist', system-ui, sans-serif; color: var(--text-primary, #eef3f7); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; margin: 0; padding: 0; }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 14px;
    border: 1px solid var(--accent-moss-muted, #5d7265);
    border-radius: 999px;
    background: var(--surface-raised, #1b2630);
    color: var(--text-primary, #eef3f7);
    text-decoration: none;
    font: 500 14px/22px 'Geist', system-ui, sans-serif;
  }
  .chip:focus-visible { outline: 2px solid var(--focus, #d9a25b); outline-offset: 3px; }
  .count { font: 500 13px/20px 'JetBrains Mono', ui-monospace, monospace; color: var(--accent-candle, #d9a25b); }
</style>
