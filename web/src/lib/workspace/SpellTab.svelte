<script lang="ts">
  // Spell tab (workspace-v3 T38): title, difficulty and concepts, the statement with its duplicate
  // Constraints and Examples removed (spell-view.ts), samples as `fn(args) → expected`, and one Constraints list.
  // Statement text is rendered through Svelte text nodes, so markup in the statement never becomes an element.
  import type { ProblemDetail } from '../api/types';
  import { spellView } from './spell-view';
  import { inline, type InlineSegment } from './statement';

  let { problem }: { problem: ProblemDetail } = $props();

  const view = $derived(spellView(problem));
</script>

<article class="spell">
  <header>
    <h1>{problem.title}</h1>
    <div class="meta">
      <span class="chip difficulty">
        <span aria-hidden="true">◆</span>
        {problem.difficulty}
      </span>
      {#each problem.concepts as concept (concept.slug)}
        <span class="chip concept">{concept.name}</span>
      {/each}
    </div>
    <p class="signature"><code>{view.signature}</code></p>
  </header>

  {#each view.blocks as block, i (i)}
    {#if block.kind === 'heading'}
      <svelte:element this={`h${block.level}`} class="block-heading">
        {@render inlineSegments(block.segments)}
      </svelte:element>
    {:else if block.kind === 'paragraph'}
      <p>
        {#each block.segments as segment, j (j)}{#if segment.code}<code>
              {segment.text}
            </code>{:else}{segment.text}{/if}{/each}
      </p>
    {:else if block.kind === 'list'}
      <ul>
        {#each block.items as item, j (j)}
          <li>{@render inlineSegments(item)}</li>
        {/each}
      </ul>
    {:else}
      <pre><code>{block.text}</code></pre>
    {/if}
  {/each}

  {#if view.samples.length > 0}
    <section aria-labelledby="samples-heading">
      <h2 id="samples-heading" class="block-heading">Samples</h2>
      <ul class="samples">
        {#each view.samples as row, i (i)}
          <li><code>{row.call} → {row.expected}</code></li>
        {/each}
      </ul>
    </section>
  {:else if view.examplesFallback === 'none'}
    <p class="muted">No examples are published for this spell.</p>
  {/if}

  {#if view.constraints.length > 0}
    <section aria-labelledby="constraints-heading">
      <h2 id="constraints-heading" class="block-heading">Constraints</h2>
      <ul>
        {#each view.constraints as line, i (i)}
          <li>{@render inlineSegments(inline(line))}</li>
        {/each}
      </ul>
    </section>
  {/if}
</article>

<!-- Inline code spans: every segment is a Svelte text node, so markup in problem text never becomes an element. -->
{#snippet inlineSegments(
  segments: InlineSegment[]
)}{#each segments as segment, j (j)}{#if segment.code}<code>
        {segment.text}
      </code>{:else}{segment.text}{/if}{/each}{/snippet}

<style>
  .spell {
    color: var(--text);
    font-family: var(--font-sans, Geist, sans-serif);
    font-size: 0.9375rem;
    line-height: 1.6;
    padding: 1rem;
  }
  h1 {
    font-size: 1.5rem;
    font-weight: 600;
    margin: 0 0 0.5rem;
  }
  .block-heading {
    font-size: 1rem;
    font-weight: 600;
    margin: 1.25rem 0 0.5rem;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }
  .chip {
    font-size: 0.75rem;
    border: 1px solid var(--border-strong);
    background: var(--raised);
    color: var(--text-muted);
    border-radius: 999px;
    padding: 0.1rem 0.6rem;
  }
  .difficulty {
    color: var(--text);
  }
  .signature code,
  code {
    font-family: var(--font-mono, 'JetBrains Mono', monospace);
    font-size: 0.875rem;
  }
  pre {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    padding: 0.6rem;
    overflow-x: auto;
  }
  .samples code {
    color: var(--text);
  }
  .muted {
    color: var(--text-muted);
  }
</style>
