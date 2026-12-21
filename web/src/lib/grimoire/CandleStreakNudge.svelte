<script lang="ts">
  // dashboard-grimoire-v3 T57: the streak nudge under the Grimoire sidebar (Requirements 15.9, 6.5). Signed-in
  // callers see their streak in real text. Anonymous callers and a failed dashboard (`streakDays` null) see nothing.
  import { createMotion } from '../motion/motion.svelte';

  let { streakDays }: { streakDays: number | null } = $props();

  let root = $state<HTMLElement | undefined>();
  const motion = createMotion(() => root);

  const message = $derived(
    streakDays === null
      ? null
      : streakDays === 0
        ? 'Light a candle tonight to start a streak.'
        : `One spell a night keeps the streak alive. You're on ${streakDays} nights.`
  );
</script>

{#if message !== null}
  <div
    class="nudge"
    bind:this={root}
    data-motion={motion.running ? 'on' : 'off'}
  >
    <img
      class="nudge-candle"
      src="/art/objects/candle-flame-96.webp"
      alt=""
      width="96"
      height="96"
      loading="lazy"
      decoding="async"
    />
    <p class="nudge-text">{message}</p>
  </div>
{/if}

<style>
  .nudge {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem;
    border-radius: 0.5rem;
    border: 1px solid var(--border);
    background: var(--surface);
  }

  .nudge-candle {
    width: 48px;
    height: 48px;
    flex-shrink: 0;
  }

  /* The candle glow runs only while motion is allowed (data-motion="on"). */
  .nudge[data-motion='on'] .nudge-candle {
    animation: nudge-glow 4s ease-in-out infinite;
  }

  @keyframes nudge-glow {
    0%,
    100% {
      opacity: 0.85;
    }
    50% {
      opacity: 1;
    }
  }

  .nudge-text {
    font-size: 0.8125rem;
    line-height: 1.25rem;
    color: var(--text);
  }
</style>
