<script>
  /** @type {{
    rows?: Array<{ number: number, white?: { ply: number, san: string } | null, black?: { ply: number, san: string } | null }>,
    reviewPly?: number | null,
    livePly?: number,
    onReview?: (ply: number) => void,
    onPrevious?: () => void,
    onNext?: () => void,
    onLive?: () => void
  }} */
  let {
    rows = [],
    reviewPly = null,
    livePly = 0,
    onReview = () => {},
    onPrevious = () => {},
    onNext = () => {},
    onLive = () => {}
  } = $props();

  /** @type {HTMLDivElement | undefined} */
  let listEl = $state();

  $effect(() => {
    if (reviewPly == null && listEl && rows.length >= 0) {
      listEl.scrollTop = listEl.scrollHeight;
    }
  });
</script>

<section class="move-history" aria-label="Move history">
  <div class="history-head">
    <h2 class="history-title">Moves</h2>
    <div class="history-controls" aria-label="History navigation">
      <button
        type="button"
        class="history-nav"
        onclick={onPrevious}
        disabled={livePly === 0 || reviewPly === 0}
      >
        Previous
      </button>
      <button
        type="button"
        class="history-nav"
        onclick={onNext}
        disabled={livePly === 0 ||
          reviewPly == null ||
          reviewPly >= livePly - 1}
      >
        Next
      </button>
      <button
        type="button"
        class="history-nav history-live"
        onclick={onLive}
        disabled={reviewPly == null}
      >
        Return to live
      </button>
    </div>
  </div>

  <div bind:this={listEl} class="history-list">
    {#if rows.length === 0}
      <p class="history-empty">Moves appear here after play starts.</p>
    {:else}
      <div class="history-grid" role="table" aria-label="Game moves">
        {#each rows as row (row.number)}
          <div class="history-row" role="row">
            <span class="move-number" role="rowheader">{row.number}.</span>
            {#each [row.white, row.black] as move, index (index)}
              <span class="move-cell" role="cell">
                {#if move}
                  <button
                    type="button"
                    class="move-button"
                    class:selected={reviewPly === move.ply}
                    aria-label={`Review move ${move.ply} by ${index === 0 ? 'White' : 'Black'}: ${move.san}`}
                    aria-current={reviewPly === move.ply ? 'true' : undefined}
                    onclick={() => onReview(move.ply)}
                  >
                    {move.san}
                  </button>
                {/if}
              </span>
            {/each}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</section>

<style>
  .move-history {
    min-width: 0;
  }

  .history-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 0.5rem;
  }

  .history-title {
    font-size: 0.8125rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .history-controls {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }

  .history-nav {
    min-height: 2rem;
    border-radius: 0.5rem;
    padding: 0.25rem 0.5rem;
    font-size: 0.75rem;
    color: var(--text-muted);
    transition:
      color 140ms ease,
      background-color 140ms ease;
  }

  .history-nav:not(:disabled):hover {
    color: var(--text);
    background: var(--surface-raised);
  }

  .history-nav:disabled {
    opacity: 0.4;
  }

  .history-live:not(:disabled) {
    color: var(--accent-candle-glow);
  }

  .history-list {
    max-height: 10.75rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    border-top: 1px solid var(--border);
    scrollbar-width: thin;
  }

  .history-grid {
    display: grid;
    font-family: var(--font-mono);
    font-size: 0.8125rem;
  }

  .history-row {
    display: grid;
    grid-template-columns: 2.25rem minmax(4.5rem, 1fr) minmax(4.5rem, 1fr);
    align-items: stretch;
    border-bottom: 1px solid color-mix(in oklab, var(--border) 70%, transparent);
  }

  .move-number {
    display: flex;
    align-items: center;
    color: var(--text-faint);
  }

  .move-cell {
    min-width: 0;
  }

  .move-button {
    width: 100%;
    min-height: 2rem;
    border-radius: 0.25rem;
    padding: 0.25rem 0.375rem;
    text-align: left;
    color: var(--text);
  }

  .move-button:hover,
  .move-button.selected {
    background: var(--surface-raised);
    color: var(--accent-candle-glow);
  }

  .move-button:focus-visible,
  .history-nav:focus-visible,
  .history-list:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  .history-empty {
    padding: 0.75rem 0;
    font-size: 0.8125rem;
    color: var(--text-faint);
  }
</style>
