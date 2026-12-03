<script lang="ts">
  // dashboard-grimoire-v3 T57: the Grimoire sidebar (Requirements 15.8, 15.9). Schools and topics come from the
  // loaded catalogue. The streak nudge sits below them. Nothing here is invented: counts are the loaded totals.
  import { onMount } from 'svelte';
  import type { SchoolSummary, TopicCount } from './catalogue-view';
  import CandleStreakNudge from './CandleStreakNudge.svelte';

  let {
    schools,
    topics,
    selectedSchool,
    selectedTopics,
    streakDays,
    onSelectSchool,
    onToggleTopic
  }: {
    schools: SchoolSummary[];
    topics: TopicCount[];
    selectedSchool: string | null;
    /** Topic slugs in the active filter. Topics combine with AND, so each entry toggles membership. */
    selectedTopics: readonly string[];
    /** Signed-in streak in days, or null for an anonymous caller or a failed dashboard. */
    streakDays: number | null;
    onSelectSchool: (slug: string | null) => void;
    onToggleTopic: (slug: string) => void;
  } = $props();

  const TOPIC_PREVIEW = 3;
  let open = $state(true);
  let showAllTopics = $state(false);
  const visibleTopics = $derived(
    showAllTopics ? topics : topics.slice(0, TOPIC_PREVIEW)
  );

  onMount(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const update = () => (open = desktop.matches);
    update();
    desktop.addEventListener('change', update);
    return () => desktop.removeEventListener('change', update);
  });
</script>

<aside class="sidebar" aria-label="Schools and topics">
  <details class="sidebar-disclosure" bind:open>
    <summary class="sidebar-summary">Schools and topics</summary>
    <h2 class="sidebar-heading">Schools</h2>
    <ul class="entries">
      <li>
        <button
          type="button"
          class="entry"
          aria-pressed={selectedSchool === null}
          onclick={() => onSelectSchool(null)}
          class:focus-candle={true}
        >
          <span>All spells</span>
        </button>
      </li>
      {#each schools as school (school.slug)}
        <li>
          <button
            type="button"
            class="entry"
            aria-pressed={selectedSchool === school.slug}
            onclick={() => onSelectSchool(school.slug)}
            class:focus-candle={true}
          >
            <span>{school.name}</span>
            <span class="count">{school.solved}/{school.total}</span>
          </button>
        </li>
      {/each}
    </ul>

    {#if topics.length > 0}
      <h2 class="sidebar-heading">Topics</h2>
      <ul class="topics">
        {#each visibleTopics as topic (topic.slug)}
          <li>
            <button
              type="button"
              class="entry topic"
              aria-pressed={selectedTopics.includes(topic.slug)}
              onclick={() => onToggleTopic(topic.slug)}
              class:focus-candle={true}
            >
              <span>{topic.name}</span>
              <span class="count">{topic.count}</span>
            </button>
          </li>
        {/each}
      </ul>
      {#if topics.length > TOPIC_PREVIEW}
        <button
          type="button"
          class="show-all"
          aria-expanded={showAllTopics}
          onclick={() => (showAllTopics = !showAllTopics)}
          class:focus-candle={true}
        >
          {showAllTopics
            ? 'Show fewer topics'
            : `Show all topics (${topics.length})`}
        </button>
      {/if}
    {/if}

    <CandleStreakNudge {streakDays} />
  </details>
</aside>

<style>
  .sidebar {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    width: 100%;
  }

  .sidebar-summary {
    display: none;
    min-height: 44px;
    align-items: center;
    font-size: 0.875rem;
    color: var(--text);
  }

  .sidebar-heading {
    font-size: 0.75rem;
    line-height: 1rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-muted);
    margin-top: 0.5rem;
  }

  .entries,
  .topics {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .entry,
  .topic {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    min-height: 44px;
    padding: 0.25rem 0.5rem;
    border-radius: 0.375rem;
    font-size: 0.875rem;
    color: var(--text);
    text-align: left;
    width: 100%;
  }

  .entry[aria-pressed='true'] {
    background: var(--raised);
    color: var(--accent-candle);
  }

  .entry:hover {
    background: var(--raised);
  }

  .count {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .show-all {
    min-height: 44px;
    font-size: 0.8125rem;
    color: var(--accent-moss);
    text-align: left;
  }
</style>
