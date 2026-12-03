<script lang="ts">
  // dashboard-grimoire-v3 T23: the wraith creature from web/static/art/creatures/. The dashboard hero uses the pale
  // wraith and the Grimoire header band uses the green one. The float loop is gated by data-motion (Requirement 6.3).
  import './wraith.css';
  import { createMotion } from '../motion/motion.svelte';

  let { name = 'wraith-pale' }: { name?: 'wraith-pale' | 'wraith-green' } =
    $props();

  let root = $state<HTMLElement | undefined>();
  const motion = createMotion(() => root);
</script>

<div
  class="wraith"
  bind:this={root}
  data-motion={motion.running ? 'on' : 'off'}
>
  <img
    src={`/art/creatures/${name}.webp`}
    alt=""
    aria-hidden="true"
    width="432"
    height="576"
    decoding="async"
    loading="lazy"
  />
</div>
