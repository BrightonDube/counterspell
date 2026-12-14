<script lang="ts">
  import { resolve } from '$app/paths';
  // Extra challenges as real rows (dashboard-grimoire-v3 T44, requirements 13.8, 1.1). The featured problem is
  // shown by the hero, so the parent passes `selectPrimaryAction(...).secondary` here. Empty input renders nothing.
  import type { SuggestedChallenge } from './types';

  interface Props {
    challenges: SuggestedChallenge[];
  }

  let { challenges }: Props = $props();

  const SHAPES = { easy: '●', medium: '◆', hard: '▲' } as const;
  const LABELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;
</script>

{#if challenges.length > 0}
  <section class="extra" aria-labelledby="extra-title">
    <h3 id="extra-title" class="title">More spells to try</h3>
    <ol class="rows">
      {#each challenges as challenge (challenge.slug)}
        <li>
          <a
            class="row"
            href={resolve('/problems/[slug]', { slug: challenge.slug })}
            class:focus-candle={true}
          >
            <span class="name">{challenge.title}</span>
            <span class="difficulty" data-difficulty={challenge.difficulty}>
              <span aria-hidden="true">{SHAPES[challenge.difficulty]}</span>
              {LABELS[challenge.difficulty]}
            </span>
            <span class="concept">{challenge.concepts[0]?.name ?? ''}</span>
          </a>
        </li>
      {/each}
    </ol>
  </section>
{/if}

<style>
  .extra {
    display: grid;
    gap: 8px;
  }
  .title {
    margin: 0;
    font:
      600 18px/26px 'Geist',
      system-ui,
      sans-serif;
    color: var(--text);
  }
  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 4px;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr auto auto;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 8px 12px;
    background: var(--raised);
    border-radius: 6px;
    color: var(--text);
    text-decoration: none;
  }
  .row:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 3px;
  }
  .name {
    font:
      500 15px/24px 'Geist',
      system-ui,
      sans-serif;
  }
  .difficulty,
  .concept {
    font:
      500 13px/20px 'Geist',
      system-ui,
      sans-serif;
    color: var(--text-muted);
  }
</style>
