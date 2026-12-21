<script lang="ts">
  // Complexity meter (workspace-v3 T53). Draws only what `meterModel` returns. Markers keep text labels, so
  // position is never the only signal (Requirement 24, 4.6).
  import type { MeterModel } from './complexity-meter';

  let { model }: { model: MeterModel } = $props();
</script>

<figure class="flex flex-col gap-2" data-testid="complexity-meter">
  <div class="relative h-3 rounded-full bg-raised" aria-hidden="true">
    {#if model.reference}
      <span
        class="absolute -top-1 h-5 w-0 border-x-[5px] border-b-[8px] border-x-transparent border-b-accent-moss"
        style:left="{model.reference.position}%"
        data-marker="reference"
      ></span>
    {/if}
    {#if model.measured}
      <span
        class="absolute top-0 size-3 -translate-x-1/2 rounded-full"
        class:bg-accent-candle={!model.measured.hollow}
        class:border-2={model.measured.hollow}
        class:border-accent-candle={model.measured.hollow}
        style:left="{model.measured.position}%"
        data-marker="measured"
        data-hollow={model.measured.hollow ? 'true' : 'false'}
      ></span>
    {/if}
  </div>
  <figcaption class="text-sm text-text-muted">{model.caption}</figcaption>
  {#if model.reference}
    <p class="font-mono text-xs text-text-subtle">
      Reference: {model.reference.label}
    </p>
  {/if}
</figure>
