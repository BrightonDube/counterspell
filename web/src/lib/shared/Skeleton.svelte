<script lang="ts">
  // dashboard-grimoire-v3 T25: a loading placeholder that keeps the final layout's box size (Requirements 14.1,
  // 14.7, 18.1, 6.8). The shimmer reuses the shared `.skeleton` class from app.css, and only while reduced
  // motion is off. It is decorative, so assistive technology ignores it.
  import { createMotion } from '../motion/motion.svelte';

  let {
    height = '1rem',
    aspectRatio = undefined,
    width = '100%'
  }: { height?: string; aspectRatio?: string; width?: string } = $props();

  let root = $state<HTMLElement | undefined>();
  const motion = createMotion(() => root);
</script>

<div
  bind:this={root}
  class="skeleton-box"
  class:skeleton={!motion.reducedMotion}
  style:width
  style:height={aspectRatio ? undefined : height}
  style:aspect-ratio={aspectRatio}
  aria-hidden="true"
></div>

<style>
  .skeleton-box {
    display: block;
    border-radius: 0.5rem;
  }

  /* Flat box when there is no shimmer. The shimmer gradient comes from the shared .skeleton class. */
  .skeleton-box:not(.skeleton) {
    background: var(--raised);
  }
</style>
