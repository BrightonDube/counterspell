<script lang="ts">
	// dashboard-grimoire-v3 T18 and T19: the painted scene, rendered as static layers inside a crop wrapper. The motion
	// (T20 to T24) is added later. Each image is decorative. A failed image hides only its own layer, and the
	// placeholder colour stays behind everything while images load (Requirements 5.1, 5.2, 5.9, 8.1 to 8.4).
	// The `variant` prop picks the crop and mask: `hero` for the dashboard hero, `band` for the Grimoire header band.
	import './scene-stage.css';
	import './scene-motion.css';
	import { SCENE_LAYERS } from './layers';

	let { variant = 'hero' }: { variant?: 'hero' | 'band' } = $props();

	/** Layer ids whose image failed to load. Only those layers are hidden. */
	let failed = $state<Record<string, boolean>>({});

	function markFailed(id: string) {
		failed = { ...failed, [id]: true };
	}
</script>

<div class="scene-crop" data-variant={variant}>
	<div class="scene" style:background-color="#0d1214">
		{#each SCENE_LAYERS as layer (layer.id)}
			<img
				class={layer.id}
				src={`/art/scene/${layer.src}`}
				srcset={layer.srcset ?? null}
				alt=""
				aria-hidden="true"
				draggable="false"
				decoding="async"
				loading={layer.eager ? 'eager' : 'lazy'}
				width={layer.width_px}
				height={layer.height_px}
				hidden={failed[layer.id] === true}
				onerror={() => markFailed(layer.id)}
				style:position="absolute"
				style:left={`${layer.left}%`}
				style:top={`${layer.top}%`}
				style:width={`${layer.width}%`}
				style:height="auto"
				style:z-index={layer.z}
				style:opacity={layer.opacity ?? null}
				style:transform-origin={layer.origin ?? null}
			/>
		{/each}
	</div>
</div>
