<script lang="ts">
  // dashboard-grimoire-v3 T29: the dashboard Familiar. It shows a still picked by `familiarModel`, idles with a
  // gentle bob, and plays one reaction when a genuinely new result arrives. Requirements 6.7, 7.3, 9.1 to 9.6,
  // 9.8, 9.9. No GSAP, no timers that change the mood, and no reaction under reduced motion.
  import { createMotion } from '../motion/motion.svelte';
  import {
    decideReaction,
    localStorageMarkerStore,
    type MarkerStore
  } from '../familiar/seen-result';
  import { familiarModel } from '../familiar/dashboard-familiar';
  import type { DashboardSubmission } from './types';

  let {
    latest,
    userKey,
    store = localStorageMarkerStore(
      typeof localStorage === 'undefined' ? undefined : localStorage
    ),
    compact = false
  }: {
    latest: DashboardSubmission | null;
    userKey: string | null;
    store?: MarkerStore;
    /** Compact slots (the empty state) show only the still, sized to the slot: no transcript, no fixed 192 px box. */
    compact?: boolean;
  } = $props();

  let root = $state<HTMLElement | undefined>();
  const motion = createMotion(() => root);

  const model = $derived(familiarModel(latest));

  // The decision runs once, on mount. It is never re-run, so a later prop change cannot trigger a second reaction.
  let decided = false;
  let pendingReaction = $state(false);
  const showReaction = $derived(
    pendingReaction && motion.reactionAllowed && !motion.reducedMotion
  );

  $effect(() => {
    if (decided) return;
    decided = true;
    const decision = decideReaction(store.read(userKey), latest?.id ?? null);
    // The marker is written at once, so a reload during the animation never replays it.
    if (decision.nextMarker !== null) store.write(userKey, decision.nextMarker);
    pendingReaction = decision.react;
  });

  function endReaction() {
    pendingReaction = false;
  }
</script>

<section
  class="familiar"
  class:compact
  bind:this={root}
  data-motion={motion.running ? 'on' : 'off'}
>
  <div class="still" class:react={showReaction} onanimationend={endReaction}>
    <img
      src={model.src}
      alt=""
      width="192"
      height="192"
      loading="lazy"
      decoding="async"
    />
  </div>
  {#if !compact}
    {#if model.kind === 'result'}
      <p class="bubble" aria-live="polite">{model.speech}</p>
    {:else}
      <p class="caption">{model.caption}</p>
    {/if}
  {/if}
</section>

<style>
  .familiar {
    position: relative;
    display: grid;
    justify-items: center;
    gap: 0.5rem;
  }

  .still {
    will-change: transform;
  }

  /* Idle bob: about 5 s, at most 4 px. Off when reduced motion or a hidden tab stops the loop. */
  .familiar[data-motion='on'] .still {
    animation: familiar-bob 5s ease-in-out infinite;
  }

  /* One reaction, 1000 ms. It is added once per new result and removed on animationend. */
  .familiar .still.react {
    animation: familiar-react 1000ms ease-in-out 1;
  }

  @keyframes familiar-bob {
    0%,
    100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-4px);
    }
  }

  @keyframes familiar-react {
    0% {
      transform: scale(1) rotate(0deg);
    }
    30% {
      transform: scale(1.06) rotate(-3deg);
    }
    65% {
      transform: scale(1.03) rotate(2deg);
    }
    100% {
      transform: scale(1) rotate(0deg);
    }
  }

  img {
    display: block;
    width: 192px;
    height: 192px;
    object-fit: contain;
  }

  /* Compact slots decide their own size; the still fills it instead of forcing the 192 px box. */
  .familiar.compact {
    width: 100%;
    height: 100%;
  }

  .familiar.compact .still,
  .familiar.compact img {
    width: 100%;
    height: auto;
  }

  .bubble,
  .caption {
    margin: 0;
    max-width: 220px;
    font-size: 0.8125rem;
    line-height: 1.5;
    text-align: center;
    color: var(--text-muted);
  }

  .bubble {
    background: var(--text);
    color: var(--bg);
    padding: 0.5rem 0.75rem;
    border-radius: 0.5rem;
  }
</style>
