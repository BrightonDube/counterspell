<script lang="ts">
  // Rail scene (workspace-v3 T49): the moonlit scene for the Familiar rail, built on the spec-1 SceneStage
  // `rail` variant. It is decorative. The placeholder colour shows while images load. There is no video.
  import SceneStage from '../scene/SceneStage.svelte';

  let { anchorX = 0 }: { anchorX?: number } = $props();
</script>

<div class="rail-scene" aria-hidden="true">
  <SceneStage variant="rail" {anchorX} />
</div>

<style>
  .rail-scene {
    position: relative;
    width: 100%;
    background: #0d1214;
    overflow: hidden;
  }
</style>
