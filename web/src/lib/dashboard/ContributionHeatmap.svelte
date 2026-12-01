<script lang="ts">
  // GitHub-inspired contribution heatmap (dashboard-redesign T08, DR-3). The data is factual UTC
  // activity from the dashboard API; no empty cell is invented as activity.
  import { onMount, tick } from 'svelte';
  import {
    buildContributionHeatmap,
    type HeatmapActivityDay,
    type HeatmapDay,
    type HeatmapRangeMonths
  } from './heatmap';

  let {
    activityStats,
    today = new Date().toISOString().slice(0, 10)
  }: { activityStats: HeatmapActivityDay[]; today?: string } = $props();

  let range = $state<HeatmapRangeMonths>(6);
  let rootElement: HTMLElement | undefined;
  let scrollerElement: HTMLElement | undefined;
  let selected = $state<HeatmapDay | null>(null);
  let focusDate = $state<string | null>(null);
  let view = $derived(buildContributionHeatmap(activityStats, today, range));
  let gridDays = $derived(view.weeks.flatMap((week) => week.days));
  let tabStopDate = $derived(
    gridDays.some((day) => day.date === focusDate)
      ? focusDate
      : (gridDays.find((day) => day.today)?.date ?? gridDays.at(-1)?.date)
  );
  let detailDays = $derived(
    gridDays
      .filter((day) => day.inSelectedRange && !day.future)
      .slice()
      .reverse()
  );

  const ranges: { value: HeatmapRangeMonths; label: string }[] = [
    { value: 3, label: '3 months' },
    { value: 6, label: '6 months' },
    { value: 12, label: '1 year' }
  ];

  function scrollToLatest(): void {
    if (!scrollerElement) return;
    scrollerElement.scrollLeft =
      scrollerElement.scrollWidth - scrollerElement.clientWidth;
  }

  onMount(() => {
    scrollToLatest();
  });

  async function chooseRange(value: HeatmapRangeMonths): Promise<void> {
    range = value;
    selected = null;
    focusDate = null;
    await tick();
    scrollToLatest();
  }

  async function moveFocus(
    event: KeyboardEvent,
    day: HeatmapDay
  ): Promise<void> {
    const offsets: Partial<Record<string, [weeks: number, weekdays: number]>> =
      {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1]
      };
    const offset = offsets[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    const index = gridDays.findIndex(
      (candidate) => candidate.date === day.date
    );
    const weekIndex = Math.floor(index / 7);
    const weekdayIndex = index % 7;
    const next =
      view.weeks[weekIndex + offset[0]]?.days[weekdayIndex + offset[1]];
    if (!next) return;
    focusDate = next.date;
    selected = next;
    await tick();
    rootElement
      ?.querySelector<HTMLButtonElement>(`[data-heatmap-date="${next.date}"]`)
      ?.focus();
  }

  function cellClass(day: HeatmapDay): string {
    if (!day.inSelectedRange)
      return 'heatmap-outside-range border border-dashed border-border/70 bg-transparent opacity-50';
    if (day.future)
      return 'border border-dashed border-text-subtle bg-transparent';
    if (day.intensity === 4) return 'bg-accent-candle';
    if (day.intensity === 3) return 'bg-accent-moss-strong';
    if (day.intensity === 2) return 'bg-accent-moss';
    if (day.intensity === 1) return 'bg-accent-moss-muted';
    return 'border border-text-subtle bg-surface';
  }

  function dayListText(day: HeatmapDay): string {
    if (day.distinctProblems === 0)
      return `${day.date}: no completed practice.`;
    return `${day.date}: ${day.distinctProblems} distinct ${day.distinctProblems === 1 ? 'problem' : 'problems'}, ${day.completedSubmits} completed ${day.completedSubmits === 1 ? 'submission' : 'submissions'}, ${day.acceptedSubmits} accepted ${day.acceptedSubmits === 1 ? 'submission' : 'submissions'}.`;
  }

  function detailText(day: HeatmapDay | null): string {
    if (!day)
      return 'Focus or point at a day to read its exact UTC practice statistics.';
    return `${day.date} (UTC): ${day.distinctProblems} distinct ${day.distinctProblems === 1 ? 'problem' : 'problems'}, ${day.completedSubmits} completed ${day.completedSubmits === 1 ? 'submission' : 'submissions'}, ${day.acceptedSubmits} accepted ${day.acceptedSubmits === 1 ? 'submission' : 'submissions'}.${day.today ? ' Today.' : ''}${day.future ? ' Future date.' : ''}${day.inSelectedRange ? '' : ' Outside the selected range.'}`;
  }
</script>

<section
  bind:this={rootElement}
  aria-labelledby="practice-activity-title"
  class="space-y-4"
>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div>
      <h2 id="practice-activity-title" class="text-lg font-semibold">
        Practice activity
      </h2>
      <p class="mt-1 text-sm text-text-muted">{view.summary}</p>
    </div>
    <div
      class="flex rounded-lg border border-border bg-raised/60 p-1"
      role="group"
      aria-label="Activity range"
    >
      {#each ranges as option (option.value)}
        <button
          type="button"
          aria-pressed={range === option.value}
          onclick={() => chooseRange(option.value)}
          class={[
            'rounded-md px-3 py-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none',
            range === option.value
              ? 'bg-accent-candle font-medium text-bg'
              : 'text-text-muted hover:text-text'
          ]}
        >
          {option.label}
        </button>
      {/each}
    </div>
  </div>

  <div bind:this={scrollerElement} class="overflow-x-auto pb-2">
    <div class="heatmap-metrics w-full">
      <div class="heatmap-layout">
        <div aria-hidden="true"></div>
        <div
          class="heatmap-months grid h-4 text-[11px] leading-4 text-text-subtle"
          style:grid-template-columns={`repeat(${view.weeks.length}, var(--heatmap-cell))`}
          aria-hidden="true"
        >
          {#each view.monthLabels as label (label.text + label.column)}
            <span style:grid-column={label.column + 1}>
              {label.text}
            </span>
          {/each}
        </div>
        <div
          class="heatmap-axis grid grid-rows-7 pt-[1px] text-[10px] leading-[10px] text-text-subtle"
          aria-hidden="true"
        >
          <span>Mon</span><span></span><span>Wed</span><span></span><span>
            Fri
          </span><span></span><span></span>
        </div>
        <div class="heatmap-weeks flex">
          {#each view.weeks as week (week.startDate)}
            <div class="heatmap-week grid grid-rows-7">
              {#each week.days as day (day.date)}
                <button
                  type="button"
                  aria-label={day.ariaLabel}
                  title={day.ariaLabel}
                  tabindex={day.date === tabStopDate ? 0 : -1}
                  data-heatmap-date={day.date}
                  onfocus={() => {
                    selected = day;
                    focusDate = day.date;
                  }}
                  onmouseenter={() => (selected = day)}
                  onclick={() => (selected = day)}
                  onkeydown={(event) => void moveFocus(event, day)}
                  class={[
                    'heatmap-cell rounded-[2px] motion-safe:transition-transform focus-visible:z-10 motion-safe:focus-visible:scale-125 focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none',
                    cellClass(day),
                    day.today ? 'ring-1 ring-accent-candle' : ''
                  ]}
                ></button>
              {/each}
            </div>
          {/each}
        </div>
      </div>
    </div>
  </div>

  <div
    class="flex flex-wrap items-center justify-between gap-3 text-xs text-text-muted"
  >
    <p role="status" class="max-w-prose">{detailText(selected)}</p>
    <div
      class="flex items-center gap-1"
      role="group"
      aria-label="Activity intensity legend"
    >
      <span>Less</span>
      <span
        class="size-[10px] rounded-[2px] border border-text-subtle bg-surface"
        aria-hidden="true"
      ></span>
      <span
        class="size-[10px] rounded-[2px] bg-accent-moss-muted"
        aria-hidden="true"
      ></span>
      <span class="size-[10px] rounded-[2px] bg-accent-moss" aria-hidden="true"
      ></span>
      <span
        class="size-[10px] rounded-[2px] bg-accent-moss-strong"
        aria-hidden="true"
      ></span>
      <span
        class="size-[10px] rounded-[2px] bg-accent-candle"
        aria-hidden="true"
      ></span>
      <span>More</span>
    </div>
  </div>

  <details
    class="rounded-lg border border-border/70 bg-raised/25 px-3 py-2 text-sm"
  >
    <summary
      class="flex min-h-8 cursor-pointer list-none items-center gap-2 rounded-sm py-1 font-medium text-text-muted focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none"
    >
      <svg
        class="disclosure-indicator size-3 shrink-0"
        viewBox="0 0 8 8"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M2 1l4 3-4 3z" fill="currentColor" />
      </svg>
      <span>Daily activity details</span>
    </summary>
    <p class="mt-2 text-xs text-text-subtle">
      Every past date in the selected range is listed newest first. Future dates
      and Monday-alignment padding outside the range are not counted.
    </p>
    <ul class="mt-2 grid gap-x-5 gap-y-1 sm:grid-cols-2">
      {#each detailDays as day (day.date)}
        <li class="text-text-muted">{dayListText(day)}</li>
      {/each}
    </ul>
  </details>
</section>

<style>
  details[open] .disclosure-indicator {
    transform: rotate(90deg);
  }

  .heatmap-metrics {
    --heatmap-cell: 8px;
    --heatmap-gap: 2px;
  }

  .heatmap-layout {
    display: grid;
    grid-template-columns: max-content max-content;
    column-gap: 0.5rem;
    row-gap: 0.25rem;
    width: max-content;
    min-width: 100%;
  }

  .heatmap-months,
  .heatmap-axis,
  .heatmap-weeks,
  .heatmap-week {
    gap: var(--heatmap-gap);
  }

  .heatmap-cell {
    width: var(--heatmap-cell);
    height: var(--heatmap-cell);
  }

  @media (min-width: 640px) {
    .heatmap-metrics {
      --heatmap-cell: 11px;
      --heatmap-gap: 3px;
    }
  }
</style>
