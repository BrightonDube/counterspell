<script lang="ts">
  // Dashboard stats strip (dashboard-grimoire-v3 T33, Requirements 11.1 to 11.4, 11.8, 8.2).
  // Every number comes from the dashboard view model. Nothing here fetches data.
  import type {
    ActivityDayStats,
    ReviewSummary,
    SolvedSummary,
    StreakSummary
  } from './types';
  import { difficultyDistribution, summariseActivity } from './summary';

  interface Props {
    solved: SolvedSummary;
    streak: StreakSummary;
    activityStats: ActivityDayStats[];
    reviewSummary: ReviewSummary | null;
    today: string;
  }

  let { solved, streak, activityStats, reviewSummary, today }: Props = $props();

  const activeDays = $derived(
    summariseActivity(activityStats, today).activeDays12Months
  );
  const dueCount = $derived(reviewSummary?.dueCount ?? 0);
  const slices = $derived(
    difficultyDistribution(solved.byDifficulty, solved.total)
  );
  const SHAPES = { easy: '●', medium: '◆', hard: '▲' } as const;
  const TOKENS = {
    easy: 'var(--accent-moss)',
    medium: 'var(--accent-candle)',
    hard: 'var(--info)'
  } as const;
  const solvedText = $derived(
    solved.publishedTotal === null
      ? `${solved.total}`
      : `${solved.total} / ${solved.publishedTotal}`
  );
</script>

<section class="stats-strip" aria-label="Dashboard statistics">
  <div class="stat">
    <img
      class="stat-icon"
      src="/art/objects/grimoire.webp"
      width="40"
      height="40"
      alt=""
      loading="lazy"
      decoding="async"
    />
    <div>
      <p class="stat-label">Spells solved</p>
      <p class="stat-value">{solvedText}</p>
    </div>
  </div>

  <div class="stat">
    <img
      class="stat-icon"
      src="/art/objects/candle-flame-96.webp"
      width="40"
      height="40"
      alt=""
      loading="lazy"
      decoding="async"
    />
    <div>
      <p class="stat-label">Streak</p>
      <p class="stat-value">
        {streak.currentDays} <span class="stat-unit">days</span>
      </p>
      {#if streak.activeToday}
        <p class="stat-note">Practised today</p>
      {/if}
    </div>
  </div>

  <div class="stat">
    <img
      class="stat-icon"
      src="/art/objects/crystal-ball-128.webp"
      width="40"
      height="40"
      alt=""
      loading="lazy"
      decoding="async"
    />
    <div>
      <p class="stat-label">Active days</p>
      <p class="stat-value">{activeDays}</p>
      <p class="stat-note">Last 12 months</p>
    </div>
  </div>

  <div class="stat">
    <img
      class="stat-icon"
      src="/art/objects/hourglass.webp"
      width="40"
      height="40"
      alt=""
      loading="lazy"
      decoding="async"
    />
    <div>
      <p class="stat-label">Reviews due</p>
      <p class="stat-value">{dueCount}</p>
    </div>
  </div>
</section>

<section class="difficulty" aria-label="Solved by difficulty">
  <p class="stat-label">Solved by difficulty</p>
  {#if solved.total === 0}
    <p class="stat-note">No spells solved yet</p>
  {:else}
    <div class="track" aria-hidden="true">
      {#each slices as slice (slice.difficulty)}
        <span
          class="segment"
          style="width: {slice.percent}%; background: {TOKENS[
            slice.difficulty
          ]};"
        ></span>
      {/each}
    </div>
    <p class="legend">
      <span aria-hidden="true" class="shapes">
        {#each slices as slice (slice.difficulty)}<span
            style="color: {TOKENS[slice.difficulty]};"
          >
            {SHAPES[slice.difficulty]}
          </span>{/each}
      </span>
      Easy {solved.byDifficulty.easy} · Medium {solved.byDifficulty.medium} · Hard
      {solved.byDifficulty.hard}
    </p>
  {/if}
</section>

<style>
  .difficulty {
    display: grid;
    gap: 8px;
    padding: 16px;
    background: var(--raised);
    border: 1px solid var(--border);
    border-radius: 8px;
  }
  .track {
    display: flex;
    height: 8px;
    border-radius: 4px;
    overflow: hidden;
    background: var(--border);
  }
  .segment {
    display: block;
    height: 100%;
  }
  .legend {
    margin: 0;
    font:
      500 13px/20px 'JetBrains Mono',
      ui-monospace,
      monospace;
    color: var(--text);
  }
  .stats-strip {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 16px;
  }
  .stat {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px;
    background: var(--raised);
    border: 1px solid var(--border);
    border-radius: 8px;
  }
  .stat-icon {
    width: 40px;
    height: 40px;
    flex: none;
  }
  .stat-label {
    margin: 0;
    font:
      500 13px/20px 'Geist',
      system-ui,
      sans-serif;
    color: var(--text-muted);
  }
  .stat-value {
    margin: 0;
    font:
      600 28px/36px 'JetBrains Mono',
      ui-monospace,
      monospace;
    color: var(--text);
  }
  .stat-unit {
    font-size: 15px;
    font-weight: 500;
  }
  .stat-note {
    margin: 0;
    font:
      400 13px/20px 'Geist',
      system-ui,
      sans-serif;
    color: var(--text-muted);
  }
</style>
