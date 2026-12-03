<script lang="ts">
  // Run pipeline (workspace-v3 T43). Renders the model from `pipelineModel` only. It never invents a step or a
  // duration: the caller passes the model built from real run events (Requirement 14, 4.4).
  import VerdictIcon from '../grimoire/VerdictIcon.svelte';
  import type { PipelineModel, StepState } from './pipeline';

  let {
    model,
    reconnecting = false,
    reducedMotion = false
  }: {
    model: PipelineModel;
    reconnecting?: boolean;
    reducedMotion?: boolean;
  } = $props();

  const ICON: Record<StepState, 'pass' | 'running' | 'queued' | 'stopped'> = {
    complete: 'pass',
    active: 'running',
    inactive: 'queued',
    stopped: 'stopped'
  };
</script>

<div class="flex flex-col gap-2" data-testid="run-pipeline">
  <ol
    class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"
    aria-label="Run progress"
  >
    {#each model.steps as step (step.id)}
      <li
        class="flex items-center gap-2"
        data-state={step.state}
        aria-current={step.state === 'active' ? 'step' : undefined}
      >
        <span
          class="text-text-muted"
          class:pulse={step.state === 'active' && !reducedMotion}
        >
          <VerdictIcon kind={ICON[step.state]} labelVisible={true} />
        </span>
        <span class="text-text" title={step.srLabel}>
          <span class="sr-only">{step.srLabel}. </span>{step.label}
        </span>
      </li>
    {/each}
  </ol>
  {#if model.line}
    <p class="text-sm text-text-muted">{model.line}</p>
  {/if}
  {#if model.duration}
    <p class="font-mono text-xs text-text-subtle">{model.duration}</p>
  {/if}
  {#if reconnecting}
    <p role="status" class="text-xs text-text-subtle">
      Reconnecting to the live result…
    </p>
  {/if}
</div>

<style>
  .pulse {
    animation: pipeline-pulse 1.6s ease-in-out infinite;
  }

  @keyframes pipeline-pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.45;
    }
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
</style>
