<script lang="ts">
  import { resolve } from '$app/paths';
  // Candle ledger: the dashboard practice grid (dashboard-grimoire-v3 T38 to T40, requirements 12.1 to 12.12).
  // It replaces the contribution heatmap. Every fact comes from the activity stats the page loads.
  import { ToggleGroup } from 'bits-ui';
  import { onMount } from 'svelte';
  import {
    activeDayList,
    buildContributionHeatmap,
    tooltipLines,
    type HeatmapActivityDay,
    type HeatmapDay,
    type HeatmapRangeMonths
  } from './heatmap';
  import { nextCell, type LedgerKey } from './ledger-nav';

  interface Props {
    activityStats: HeatmapActivityDay[];
    today?: string;
  }

  let { activityStats, today = new Date().toISOString().slice(0, 10) }: Props =
    $props();

  let range = $state<HeatmapRangeMonths>(6);
  let focusIndex = $state(0);
  let tooltipIndex = $state<number | null>(null);
  let cellElements: (HTMLButtonElement | undefined)[] = [];
  let scroller = $state<HTMLElement | undefined>();

  // Start each range at its latest end, so today's cells are in view on narrow screens.
  $effect(() => {
    void view.weeks.length;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
  });

  onMount(() => {
    const wide =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(min-width: 768px)').matches
        : true;
    range = wide ? 6 : 3;
  });

  const view = $derived(buildContributionHeatmap(activityStats, today, range));
  const days = $derived(view.weeks.flatMap((week) => week.days));
  const hasActivity = $derived(
    activityStats.some((day) => day.distinctProblems > 0)
  );
  const selectable = $derived(days.map((day) => !day.future));
  const cellSize = $derived(range === 12 ? 11 : 21);
  const cellStep = $derived(cellSize + 4);
  const details = $derived(activeDayList(view));
  const tooltipDay = $derived(
    tooltipIndex === null ? null : (days[tooltipIndex] ?? null)
  );
  const LEVELS = [
    'Unlit',
    'Smouldering',
    'Glowing',
    'Bright',
    'Blazing'
  ] as const;
  const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Keeps the roving tab stop on today when the grid first loads or the range changes.
  $effect(() => {
    const todayIndex = days.findIndex((day) => day.today);
    focusIndex = todayIndex >= 0 ? todayIndex : Math.max(days.length - 1, 0);
  });

  function focusCell(index: number): void {
    focusIndex = index;
    cellElements[index]?.focus();
  }

  function onKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Escape') {
      tooltipIndex = null;
      return;
    }
    const keys: string[] = [
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Home',
      'End'
    ];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const next = nextCell(index, event.key as LedgerKey, selectable);
    tooltipIndex = next;
    focusCell(next);
  }

  function showTooltip(index: number): void {
    tooltipIndex = index;
  }

  function hideTooltip(): void {
    tooltipIndex = null;
  }

  function chooseRange(value: string): void {
    const parsed = Number(value);
    if (parsed === 3 || parsed === 6 || parsed === 12) range = parsed;
  }

  function intensityLabel(day: HeatmapDay): string {
    return LEVELS[day.intensity];
  }
</script>

<section class="ledger" aria-labelledby="ledger-title">
  <header class="ledger-head">
    <h2 id="ledger-title" class="ledger-title">Candle ledger</h2>
    <ToggleGroup.Root
      type="single"
      value={String(range)}
      onValueChange={chooseRange}
      class="range"
      aria-label="Ledger range"
    >
      <ToggleGroup.Item value="3" class="range-item">3 months</ToggleGroup.Item>
      <ToggleGroup.Item value="6" class="range-item">6 months</ToggleGroup.Item>
      <ToggleGroup.Item value="12" class="range-item">1 year</ToggleGroup.Item>
    </ToggleGroup.Root>
  </header>

  {#if !hasActivity}
    <div class="empty">
      <svg
        class="unlit"
        viewBox="0 0 48 48"
        width="48"
        height="48"
        aria-hidden="true"
        focusable="false"
      >
        <rect
          x="18"
          y="16"
          width="12"
          height="28"
          rx="2"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        />
        <path
          d="M24 8c3 4 4 6 0 9-4-3-3-5 0-9z"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        />
      </svg>
      <p>Light your first candle: practise a spell.</p>
      <a href={resolve('/problems')} class:focus-candle={true}>
        Open the Grimoire
      </a>
    </div>
  {:else}
    <p class="summary">{view.summary}</p>

    <div class="scroller ledger-scroll" bind:this={scroller}>
      <div
        class="month-row"
        aria-hidden="true"
        style="height: 20px; position: relative;"
      >
        {#each view.monthLabels as label (label.column)}
          <span class="month" style="left: {label.column * cellStep}px;">
            {label.text}
          </span>
        {/each}
      </div>

      <div
        class="grid"
        role="grid"
        tabindex="-1"
        aria-label="Practice by day, Monday to Sunday, from the earliest day in the range to today"
        style="--cell: {cellSize}px;"
        onmouseleave={hideTooltip}
        onblur={hideTooltip}
      >
        {#each WEEKDAY_LABELS as weekday, weekdayIndex (weekday)}
          <span
            class="row-label"
            aria-hidden="true"
            style="grid-row: {weekdayIndex + 1};"
          >
            {weekday}
          </span>
        {/each}
        {#each view.weeks as week, weekIndex (week.startDate)}
          {#each week.days as day, dayIndex (day.date)}
            {@const index = weekIndex * 7 + dayIndex}
            <div
              class="cell-wrap"
              role="gridcell"
              style="grid-row: {dayIndex + 1}; grid-column: {weekIndex + 1};"
            >
              <button
                bind:this={cellElements[index]}
                type="button"
                class={day.inSelectedRange ? 'cell' : 'cell outside-range'}
                data-intensity={day.intensity}
                data-today={day.today ? 'true' : undefined}
                data-active={day.active ? 'true' : undefined}
                tabindex={index === focusIndex ? 0 : -1}
                aria-label={day.ariaLabel}
                aria-describedby={tooltipIndex === index
                  ? 'ledger-tooltip'
                  : undefined}
                disabled={day.future}
                onfocus={() => {
                  focusIndex = index;
                  showTooltip(index);
                }}
                onmouseenter={() => showTooltip(index)}
                onclick={() => showTooltip(index)}
                onkeydown={(event) => onKeydown(event, index)}
                class:focus-candle={true}
              >
                <span class="sr-only">{intensityLabel(day)}</span>
              </button>
            </div>
          {/each}
        {/each}
      </div>
    </div>

    {#if tooltipDay}
      <div id="ledger-tooltip" role="tooltip" class="tooltip">
        {#each tooltipLines(tooltipDay) as line (line)}
          <p>{line}</p>
        {/each}
      </div>
    {/if}

    <ul class="legend" aria-label="Intensity legend">
      {#each LEVELS as level, levelIndex (level)}
        <li data-intensity={levelIndex}>{level}</li>
      {/each}
    </ul>

    <details class="list-days">
      <summary>List active days</summary>
      <ol>
        {#each details as day (day.date)}
          <li>{tooltipLines(day).join(', ')}</li>
        {/each}
      </ol>
    </details>
  {/if}
</section>

<style>
  .ledger {
    display: grid;
    gap: 12px;
  }
  .ledger-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .ledger-title {
    margin: 0;
    font:
      600 18px/26px 'Geist',
      system-ui,
      sans-serif;
  }
  .ledger-head :global(.range) {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .ledger-head :global(.range-item) {
    padding: 5px 9px;
    border: 1px solid var(--border);
    border-radius: 6px;
    color: var(--text-muted);
    font-size: 13px;
  }
  .ledger-head :global(.range-item[data-state='on']) {
    border-color: var(--accent-moss-muted);
    background: var(--raised);
    color: var(--text);
  }
  .ledger-head :global(.range-item:focus-visible) {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .summary {
    margin: 0;
    font:
      400 13px/20px 'Geist',
      system-ui,
      sans-serif;
    color: var(--text-muted);
  }
  .scroller {
    overflow-x: auto;
    padding: 5px;
  }
  .month-row {
    position: relative;
  }
  .month {
    position: absolute;
    top: 0;
    font:
      500 12px/20px 'Geist',
      system-ui,
      sans-serif;
    color: var(--text-muted);
  }
  .grid {
    display: grid;
    width: max-content;
    grid-template-rows: repeat(7, var(--cell));
    grid-auto-columns: var(--cell);
    gap: 4px;
    position: relative;
  }
  .row-label {
    display: none;
  }
  .grid .cell-wrap {
    min-width: 0;
    min-height: 0;
  }
  .grid .cell {
    display: block;
    width: var(--cell);
    height: var(--cell);
    min-width: 0;
    min-height: 0;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--intensity-fill, var(--raised));
    padding: 0;
  }
  [data-intensity='1'] {
    --intensity-fill: var(--accent-moss-deep);
  }
  [data-intensity='2'] {
    --intensity-fill: var(--accent-moss-muted);
  }
  [data-intensity='3'] {
    --intensity-fill: var(--accent-candle);
  }
  [data-intensity='4'] {
    --intensity-fill: var(--accent-candle-glow);
  }
  .grid .cell.outside-range {
    border-style: dashed;
    opacity: 0.5;
    background: transparent;
  }
  .cell[data-today='true'] {
    outline: 1px dashed var(--text-muted);
    outline-offset: 2px;
  }
  .cell:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 3px;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .tooltip {
    padding: 8px 12px;
    background: var(--raised);
    border: 1px solid var(--border);
    border-radius: 6px;
    font:
      400 13px/20px 'Geist',
      system-ui,
      sans-serif;
  }
  .tooltip p {
    margin: 0;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    list-style: none;
    margin: 0;
    padding: 0;
    font:
      500 12px/20px 'Geist',
      system-ui,
      sans-serif;
  }
  .legend li {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .legend li::before {
    content: '';
    box-sizing: border-box;
    width: 10px;
    height: 10px;
    border: 1px solid var(--border);
    border-radius: 2px;
    background: var(--intensity-fill, var(--raised));
  }
  .list-days ol {
    margin: 8px 0 0;
    padding-left: 20px;
  }
  .empty {
    display: grid;
    justify-items: start;
    gap: 8px;
    color: var(--text-muted);
    font:
      400 15px/24px 'Geist',
      system-ui,
      sans-serif;
  }
  .unlit {
    color: var(--text-subtle);
  }
</style>
