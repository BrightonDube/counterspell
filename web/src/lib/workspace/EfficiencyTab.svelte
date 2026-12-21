<script lang="ts">
  // Efficiency tab (workspace-v3 T46). Text only, from efficiencyModel. The points table is the text
  // alternative for the timing chart. The ranking word stays out of the copy; a top result says it matches the reference.
  import type { EfficiencyModel } from './efficiency-view';

  let { model }: { model: EfficiencyModel } = $props();
</script>

<section class="efficiency" aria-labelledby="efficiency-heading">
  <h2 id="efficiency-heading">Efficiency</h2>
  <p class="state">{model.text}</p>

  {#if model.points.length > 0}
    <table>
      <caption>Median time by input size</caption>
      <thead>
        <tr><th scope="col">Input size n</th><th scope="col">Median</th></tr>
      </thead>
      <tbody>
        {#each model.points as point (point.n)}
          <tr>
            <td>{point.n}</td>
            <td>{point.median ?? 'pending'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}

  {#if model.fact}
    <dl class="fact">
      <dt>Looks</dt>
      <dd>{model.fact.looks}, {model.fact.confidence}</dd>
      <dt>Reference</dt>
      <dd>{model.fact.reference}</dd>
      {#if model.fact.ratio}
        <dt>Against baseline</dt>
        <dd>{model.fact.ratio}</dd>
      {/if}
    </dl>
    {#if model.fact.matches}
      <p class="match">Matches reference complexity</p>
    {/if}
  {/if}
</section>

<style>
  .efficiency {
    padding: 0.75rem;
    color: var(--text);
    font-family: var(--font-sans, Geist, sans-serif);
    font-size: 0.875rem;
  }
  h2 {
    font-size: 1rem;
    font-weight: 600;
    margin: 0 0 0.5rem;
  }
  .state {
    margin: 0 0 0.75rem;
    color: var(--text-muted);
  }
  table {
    border-collapse: collapse;
    margin-bottom: 0.75rem;
    font-family: var(--font-mono, 'JetBrains Mono', monospace);
  }
  caption {
    text-align: left;
    color: var(--text-muted);
    margin-bottom: 0.25rem;
  }
  th,
  td {
    padding: 0.25rem 0.75rem 0.25rem 0;
    text-align: left;
  }
  .fact {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.25rem 0.75rem;
    margin: 0 0 0.5rem;
  }
  dt {
    color: var(--text-muted);
  }
  dd {
    margin: 0;
  }
  .match {
    color: var(--success);
    font-weight: 600;
    margin: 0;
  }
</style>
