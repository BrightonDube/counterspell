<script lang="ts">
  // dashboard-grimoire-v3 T24: the lantern prop, with a candle glow inside it. The sway and the glow are gated by
  // data-motion, so they stop when the stage is off screen, the tab is hidden or reduced motion is on.
  import './props.css';
  import { createMotion } from '../motion/motion.svelte';

  let root = $state<HTMLElement | undefined>();
  const motion = createMotion(() => root);
</script>

<div
  class="lantern"
  bind:this={root}
  data-motion={motion.running ? 'on' : 'off'}
>
  <div class="lantern-body">
    <img
      src="/art/objects/lantern-corpse-light.webp"
      alt=""
      aria-hidden="true"
      width="512"
      height="512"
      decoding="async"
      loading="lazy"
    />
    <span class="candle-glow" aria-hidden="true"></span>
  </div>
</div>
