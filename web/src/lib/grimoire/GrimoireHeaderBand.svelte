<script lang="ts">
  // dashboard-grimoire-v3 T56: the Grimoire header band (Requirements 15.1, 15.2, 15.3, 5.6, 5.7). The title and the
  // progress line are real text. The art zone uses the scene band and the green wraith.
  import SceneStage from '../scene/SceneStage.svelte';
  import Wraith from '../scene/Wraith.svelte';

  let {
    signedIn,
    masteredCount,
    totalPublished,
    shown
  }: {
    signedIn: boolean;
    /** Problems the learner has solved across the loaded catalogue. */
    masteredCount: number;
    /** Every published problem, or null when the server does not send the count. */
    totalPublished: number | null;
    /** Problems in the loaded list. */
    shown: number;
  } = $props();

  const published = $derived(totalPublished ?? shown);
  const truncated = $derived(totalPublished !== null && totalPublished > shown);
  const percent = $derived(
    published === 0 ? 0 : Math.round((masteredCount / published) * 100)
  );
  const progressLabel = $derived(
    `${masteredCount} of ${published} spells mastered`
  );
</script>

<header class="band">
  <div class="band-text">
    <h1 class="band-title">Grimoire</h1>
    <p class="band-support">
      {truncated
        ? 'Explore spells by school of magic.'
        : 'Every published spell, grouped by school of magic.'}
    </p>

    {#if signedIn}
      <p class="band-progress">{progressLabel}</p>
      <div class="band-bar" role="img" aria-label={progressLabel}>
        <span class="band-bar-fill" style:width={`${percent}%`}></span>
      </div>
    {:else}
      <p class="band-progress">{published} published spells</p>
    {/if}

    {#if truncated}
      <p class="band-notice">
        Showing the first {shown} spells. Search and filters apply to these spells.
      </p>
    {/if}
  </div>

  <div class="band-art">
    <SceneStage variant="band" />
    <Wraith name="wraith-green" />
  </div>
</header>

<style>
  .band {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 45%);
    gap: 1.5rem;
    align-items: center;
    padding: 2rem;
    border-radius: 0.75rem;
    border: 1px solid var(--border);
    background: var(--surface);
    overflow: hidden;
  }

  .band-text {
    position: relative;
    z-index: 1;
    background: var(--surface);
    padding-right: 1rem;
  }

  .band-title {
    font-family: var(--font-sans);
    font-size: 2rem;
    line-height: 2.5rem;
    font-weight: 600;
    color: var(--text);
  }

  .band-support {
    margin-top: 0.25rem;
    font-size: 0.875rem;
    line-height: 1.25rem;
    color: var(--text-muted);
  }

  .band-progress {
    margin-top: 1rem;
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    line-height: 1.25rem;
    color: var(--text);
  }

  .band-bar {
    margin-top: 0.5rem;
    height: 4px;
    max-width: 20rem;
    border-radius: 999px;
    background: var(--raised);
    overflow: hidden;
  }

  .band-bar-fill {
    display: block;
    height: 100%;
    background: var(--accent-candle);
  }

  .band-notice {
    margin-top: 0.75rem;
    font-size: 0.8125rem;
    line-height: 1.25rem;
    color: var(--text-muted);
  }

  .band-art {
    position: relative;
    aspect-ratio: 16 / 5;
    min-height: 8rem;
    border-radius: 0.5rem;
    overflow: hidden;
    background: #0d1214;
  }

  @media (max-width: 767px) {
    .band {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.5rem;
      padding: 0.75rem;
    }

    .band-text {
      padding-right: 0;
    }

    .band-progress,
    .band-notice {
      margin-top: 0.5rem;
    }

    .band-art {
      min-height: 5rem;
      aspect-ratio: 4 / 1;
    }
  }
</style>
