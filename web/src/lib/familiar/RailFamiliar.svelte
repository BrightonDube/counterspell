<script module lang="ts">
  // One reaction lasts this long (workspace-v3 T51): every reaction is 800 to 1200 ms.
  export const REACTION_MS = 1000;
</script>

<script lang="ts">
  // Familiar still in the rail (workspace-v3 T50). The still comes from familiarStill, so only a measured
  // `familiar` event changes it. The still crossfades over 300 ms (none under reduced motion). The idle bob
  // is 5 s, at most 4 px, and runs only while motion is allowed (data-motion).
  import { fade } from 'svelte/transition';
  import { createMotion } from '../motion/motion.svelte';
  import { familiarStill } from './familiar-still';
  import { MOOD_NAMES } from './types';
  import type { RunStreamState } from '../runs/reducer';
  import type { ReactionKind } from './seen-result';

  let {
    stream,
    hidden = false,
    muted = false,
    reaction = null,
    reactionSeq = 0,
    onShow
  }: {
    stream: RunStreamState | undefined;
    hidden?: boolean;
    muted?: boolean;
    /** The one reaction for the newest live result, or null. Set by the shell's reaction effect. */
    reaction?: ReactionKind | null;
    /** Changes once per reaction, so the animation restarts even when the kind repeats. */
    reactionSeq?: number;
    onShow?: () => void;
  } = $props();

  let root = $state<HTMLElement | undefined>();
  const motion = createMotion(() => root);

  // Muted and reduced-motion visitors see the still and the text line only, with no reaction classes.
  const playing = $derived(
    reaction !== null && !muted && !motion.reducedMotion ? reaction : null
  );

  const still = $derived(familiarStill(stream));
  const fadeMs = $derived(motion.reducedMotion ? 0 : 300);
  // The live line changes only when the mood changes, not on every stream update.
  const liveText = $derived(
    still.kind === 'mood'
      ? `Familiar: ${MOOD_NAMES[still.mood]}`
      : 'Familiar: waiting for a run'
  );
</script>

{#if hidden}
  <button type="button" class="show" onclick={() => onShow?.()}>
    Show the Familiar
  </button>
{:else}
  <div
    class="familiar"
    bind:this={root}
    data-motion={motion.running ? 'on' : 'off'}
  >
    <div class="bob">
      {#key reactionSeq}
        <div class="react" data-reaction={playing ?? undefined}>
          {#key still.src}
            <img
              class="still"
              src={still.src}
              srcset={still.kind === 'mood' ? still.srcset : undefined}
              sizes="180px"
              alt=""
              aria-hidden="true"
              width="180"
              height="180"
              decoding="async"
              transition:fade={{ duration: fadeMs }}
            />
          {/key}
        </div>
      {/key}
    </div>
    <p class="live" aria-live="polite">{liveText}</p>
  </div>
{/if}

<style>
  .familiar {
    display: grid;
    justify-items: center;
    gap: 0.35rem;
  }
  .still {
    display: block;
    width: 180px;
    height: 180px;
    object-fit: contain;
  }
  .live {
    margin: 0;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }
  .show {
    font: inherit;
    min-height: 44px;
    min-width: 44px;
    color: var(--text);
    background: var(--raised);
    border: 1px solid var(--border-strong);
    border-radius: 0.375rem;
    padding: 0.3rem 0.8rem;
    cursor: pointer;
  }
  .show:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  /* One reaction per live result, 1000 ms (REACTION_MS). Crack and glower shake, laugh bounces, pulse swells. */
  .react[data-reaction='crack_burst'] {
    animation: react-crack 1000ms ease-out 1 both;
  }
  .react[data-reaction='laugh_burst'] {
    animation: react-laugh 1000ms ease-out 1 both;
  }
  .react[data-reaction='pulse'] {
    animation: react-pulse 1000ms ease-out 1 both;
  }
  .react[data-reaction='glower'] {
    animation: react-glower 1000ms ease-out 1 both;
  }
  @keyframes react-crack {
    0%,
    100% {
      transform: translateX(0);
    }
    20%,
    60% {
      transform: translateX(-3px);
    }
    40%,
    80% {
      transform: translateX(3px);
    }
  }
  @keyframes react-laugh {
    0%,
    100% {
      transform: translateY(0);
    }
    30%,
    60% {
      transform: translateY(-8px);
    }
  }
  @keyframes react-pulse {
    0%,
    100% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.04);
    }
  }
  @keyframes react-glower {
    0%,
    100% {
      filter: brightness(1);
    }
    50% {
      filter: brightness(0.7);
    }
  }

  /* Idle bob: 5 s, at most 4 px, only while motion is allowed. */
  [data-motion='on'] .bob {
    animation: familiar-bob 5s ease-in-out infinite;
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
</style>
