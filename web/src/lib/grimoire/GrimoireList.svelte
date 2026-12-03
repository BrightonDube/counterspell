<script lang="ts">
  import { resolve } from '$app/paths';
  // dashboard-grimoire-v3 T60-T61: the Grimoire list, grouped by school (Requirements 15.4-15.7, 16.3, 3.7). Each row
  // is one link with a single tab stop. Difficulty is shown as text with a shape marker, never colour alone.
  // T61 adds the loading, error and empty states (Requirements 18.1-18.4).
  import type { SchoolGroup } from './catalogue-view';
  import CandleStatusIcon from './CandleStatusIcon.svelte';
  import Skeleton from '../shared/Skeleton.svelte';
  import './grimoire-row.css';

  let {
    groups,
    expanded,
    onToggle,
    phase = 'ready',
    emptyKind = 'none-published',
    onRetry = () => {},
    onClearFilters = () => {}
  }: {
    groups: SchoolGroup[];
    /** School slugs that are open. */
    expanded: ReadonlySet<string>;
    onToggle: (slug: string) => void;
    /** `loading` shows skeleton rows, `error` shows a retry, `ready` shows the list or an empty state. */
    phase?: 'loading' | 'error' | 'ready';
    /** Which empty state to show when `groups` is empty: nothing published, or filters match nothing. */
    emptyKind?: 'none-published' | 'no-matches';
    onRetry?: () => void;
    onClearFilters?: () => void;
  } = $props();

  const DIFFICULTY_NAMES = {
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard'
  } as const;
</script>

{#if phase === 'loading'}
  <div class="list" aria-busy="true" aria-label="Loading spells">
    {#each [0, 1, 2, 3] as index (index)}
      <Skeleton height="60px" />
    {/each}
  </div>
{:else if phase === 'error'}
  <div class="state" role="alert">
    <p class="state-text">The catalogue could not load. Try again shortly.</p>
    <button type="button" class="state-action focus-candle" onclick={onRetry}>
      Try again
    </button>
  </div>
{:else if groups.length === 0 && emptyKind === 'no-matches'}
  <div class="state">
    <p class="state-title">No spells match these filters</p>
    <button
      type="button"
      class="state-action focus-candle"
      onclick={onClearFilters}
    >
      Clear filters
    </button>
  </div>
{:else if groups.length === 0}
  <div class="state">
    <p class="state-title">No spells are published yet</p>
  </div>
{:else}
  <div class="list">
    <p class="column-label">Sorted: unsolved first</p>

    {#each groups as group (group.slug)}
      {@const open = expanded.has(group.slug)}
      <section class="school" aria-label={group.name}>
        <button
          type="button"
          class="school-head focus-candle"
          aria-expanded={open}
          onclick={() => onToggle(group.slug)}
        >
          <span class="school-name">{group.name}</span>
          <span class="school-count">{group.solved} / {group.total}</span>
          <span
            class="mini-bar"
            role="img"
            aria-label={`${group.solved} of ${group.total} solved`}
          >
            <span
              class="mini-bar-fill"
              style:width={group.total === 0
                ? '0%'
                : `${Math.round((group.solved / group.total) * 100)}%`}
            ></span>
          </span>
        </button>

        {#if open}
          <ul class="rows">
            {#each group.rows as problem (problem.slug)}
              <li>
                <a
                  class="row focus-candle"
                  href={resolve('/problems/[slug]', { slug: problem.slug })}
                  data-row
                >
                  <CandleStatusIcon status={problem.status} />
                  <span class="row-title">{problem.title}</span>
                  <span class="row-topics">
                    {#each problem.concepts as concept (concept.slug)}
                      <span class="topic-chip">{concept.name}</span>
                    {/each}
                  </span>
                  <span
                    class="row-difficulty"
                    data-difficulty={problem.difficulty}
                  >
                    <svg
                      class="marker"
                      viewBox="0 0 10 10"
                      width="10"
                      height="10"
                      aria-hidden="true"
                    >
                      {#if problem.difficulty === 'easy'}
                        <circle cx="5" cy="5" r="4" fill="currentColor" />
                      {:else if problem.difficulty === 'medium'}
                        <path d="M5 1 L9 5 L5 9 L1 5 Z" fill="currentColor" />
                      {:else}
                        <path d="M5 1 L9.5 9 L0.5 9 Z" fill="currentColor" />
                      {/if}
                    </svg>
                    {DIFFICULTY_NAMES[problem.difficulty]}
                  </span>
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    {/each}
  </div>
{/if}

<style>
  .list {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .state {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 2rem;
    border: 1px dashed var(--border-strong);
    border-radius: 0.75rem;
    background: var(--surface);
  }

  .state-title,
  .state-text {
    font-size: 0.9375rem;
    line-height: 1.5rem;
    color: var(--text);
  }

  .state-action {
    min-height: 44px;
    padding: 0 1rem;
    border-radius: 0.5rem;
    border: 1px solid var(--border-strong);
    background: var(--raised);
    color: var(--accent-candle);
  }

  .column-label {
    font-size: 0.75rem;
    line-height: 1rem;
    color: var(--text-muted);
  }

  .school {
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--surface);
    overflow: hidden;
  }

  .school-head {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto 90px;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    min-height: 44px;
    padding: 0.75rem 1rem;
    text-align: left;
    color: var(--text);
  }

  .school-name {
    font-size: 0.9375rem;
    font-weight: 600;
  }

  .school-count {
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    color: var(--text-muted);
  }

  .mini-bar {
    display: block;
    width: 90px;
    height: 4px;
    border-radius: 999px;
    background: var(--raised);
    overflow: hidden;
  }

  .mini-bar-fill {
    display: block;
    height: 100%;
    background: var(--accent-candle);
  }

  .rows {
    display: flex;
    flex-direction: column;
  }

  .row {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) auto 96px;
    align-items: center;
    gap: 0.75rem;
    min-height: 60px;
    padding: 0.5rem 1rem;
    border-top: 1px solid var(--border);
    color: var(--text);
    text-decoration: none;
  }

  .row:hover {
    background: var(--raised);
  }

  .row-title {
    font-size: 0.9375rem;
    line-height: 1.5rem;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .row-topics {
    display: flex;
    gap: 0.375rem;
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .topic-chip {
    padding: 0.125rem 0.5rem;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .row-difficulty {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.375rem;
    font-size: 0.8125rem;
    color: var(--text-muted);
    text-align: right;
  }

  .marker {
    color: var(--accent-moss);
  }
</style>
