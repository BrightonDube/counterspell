<script lang="ts">
  // Editor skeleton (workspace-v3 T42). It has the editor's final shape (toolbar, gutter, lines), so the layout
  // does not move when Monaco arrives. It is decorative.
  let { lines = 14 }: { lines?: number } = $props();
</script>

<div class="editor-skeleton" aria-hidden="true">
  <div class="bar"></div>
  <div class="body">
    <div class="gutter">
      {#each Array(lines) as _, i (i)}<span>{i + 1}</span>{/each}
    </div>
    <div class="lines">
      {#each Array(lines) as _, i (i)}<span
          class="line"
          style:width="{40 + ((i * 37) % 50)}%"
        ></span>{/each}
    </div>
  </div>
</div>

<style>
  .editor-skeleton {
    height: 100%;
    min-height: 320px;
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    overflow: hidden;
  }
  .bar {
    height: 2.25rem;
    background: var(--raised);
    border-bottom: 1px solid var(--border);
  }
  .body {
    display: grid;
    grid-template-columns: 3rem 1fr;
    flex: 1;
    padding: 0.5rem 0;
  }
  .gutter {
    display: grid;
    justify-items: end;
    padding-right: 0.75rem;
    color: var(--accent-moss-muted);
    font-family: var(--font-mono, 'JetBrains Mono', monospace);
    font-size: 0.75rem;
    line-height: 1.6;
  }
  .lines {
    display: grid;
    align-content: start;
    gap: 0.6rem;
    padding-right: 1rem;
  }
  .line {
    display: block;
    height: 0.5rem;
    background: var(--raised);
    border-radius: 0.25rem;
  }
</style>
