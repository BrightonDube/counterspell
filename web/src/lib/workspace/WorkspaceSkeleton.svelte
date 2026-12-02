<script lang="ts">
  // The loading placeholder for the problem workspace (workspace-v3 T34, Requirement 7.1). It keeps the final
  // shape: a toolbar row, the problem pane, the editor and the rail. Each box is decorative, and the status
  // region carries the words for assistive technology.
  import Skeleton from '../shared/Skeleton.svelte';
</script>

<div class="workspace-skeleton" role="status" aria-label="Loading problem">
  <div class="region toolbar"><Skeleton height="2.5rem" width="60%" /></div>
  <div class="region pane">
    <Skeleton height="1.25rem" width="45%" />
    <Skeleton height="6rem" />
    <Skeleton height="10rem" />
  </div>
  <div class="region editor"><Skeleton height="20rem" /></div>
  <div class="region rail"><Skeleton height="14rem" /></div>
  <span class="sr-only">Loading problem…</span>
</div>

<style>
  .workspace-skeleton {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr);
    grid-template-areas:
      'toolbar toolbar toolbar'
      'pane editor rail';
    gap: 1rem;
    padding: 1rem;
  }

  .toolbar {
    grid-area: toolbar;
  }

  .pane {
    grid-area: pane;
    display: grid;
    gap: 0.75rem;
  }

  .editor {
    grid-area: editor;
  }

  .rail {
    grid-area: rail;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
</style>
