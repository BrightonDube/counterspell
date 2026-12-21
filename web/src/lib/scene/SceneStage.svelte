<script lang="ts">
	// dashboard-grimoire-v3 T18, T19 and T21: the painted scene, rendered as static layers inside a crop wrapper, with
	// the bats added on top. The motion (T22 onward) is added later. Each image is decorative. A failed image hides
	// only its own layer, and the placeholder colour stays behind everything while images load (Requirements 5.1,
	// 5.2, 5.9, 6.4, 8.1 to 8.4). The `variant` prop picks the crop and mask: `hero` or `band`.
	import './scene-stage.css';
	import './scene-motion.css';
	import './bats.css';
	import { SCENE_LAYERS } from './layers';
	import { createMotion } from '../motion/motion.svelte';

	type NearBatId = 'a' | 'b' | 'c';

	let {
		variant = 'hero',
		nearBats = ['a'],
		distantBats = 1,
		still = false,
		fogDrift = false,
		anchorX = 0
	}: {
		variant?: 'hero' | 'band' | 'foot' | 'rail';
		/** Which near bats to show. The default is one bat (a). */
		nearBats?: readonly NearBatId[];
		/** How many distant bats to show, 0 to 3. The default is one. */
		distantBats?: number;
		/** Renders the reduced-motion composition: every animation is off. */
		still?: boolean;
		/** Only the two fog layers drift. Every other layer and bat stays still. */
		fogDrift?: boolean;
		/** The rail variant shifts the stage left by this percentage, to keep the anchor art in view. Starts at 0. */
		anchorX?: number;
	} = $props();

	/** The layers the foot variant paints: sky, graves and the two fog banks. */
	const FOOT_LAYERS: readonly string[] = ['sky', 'graves', 'fog-mid', 'fog-near'];
	const visibleLayers = $derived(
		variant === 'foot'
			? FOOT_LAYERS.map((id) => SCENE_LAYERS.find((layer) => layer.id === id)).filter(
					(layer): layer is (typeof SCENE_LAYERS)[number] => layer !== undefined
				)
			: SCENE_LAYERS
	);

	/** Near bat timings from ANIMATION-NOTES. Bat a crosses in 11 s (design.md), so one crossing runs about every 11 s. */
	const NEAR_BATS: Record<
		NearBatId,
		{ size: number; top: number; cross: number; direction: 'ltr' | 'rtl'; bob: number; bobPeriod: number; flap: number; delay: number; z: number }
	> = {
		a: { size: 13.54, top: 17.59, cross: 11, direction: 'ltr', bob: 26, bobPeriod: 4.5, flap: 0.6, delay: 0, z: 10 },
		b: { size: 7.81, top: 30.56, cross: 4.5, direction: 'rtl', bob: 18, bobPeriod: 2.25, flap: 0.45, delay: -1.35, z: 10 },
		c: { size: 5, top: 12.04, cross: 3, direction: 'ltr', bob: 12, bobPeriod: 1.5, flap: 0.3, delay: -1.8, z: 10 }
	};

	/** Distant bat lanes. Each crosses right to left in 18 s, with the notes' phase offsets doubled to match. */
	const DISTANT_BATS = [
		{ size: 2.29, top: 8.8, delay: -1.8 },
		{ size: 1.77, top: 15.28, delay: -8.1 },
		{ size: 1.35, top: 22.22, delay: -13.5 }
	];

	/** Layer ids whose image failed to load. Only those layers are hidden. */
	let failed = $state<Record<string, boolean>>({});

	function markFailed(id: string) {
		failed = { ...failed, [id]: true };
	}

	const sceneArt = (name: string) => `/art/scene/${name}`;
	const sceneSrcset = (srcset: string | undefined) =>
		srcset?.split(', ').map(sceneArt).join(', ') ?? null;

	/** The stage element, watched for viewport position. */
	let stageEl = $state<HTMLElement | undefined>();
	/** Loops run only while the stage is on screen, the tab is visible and reduced motion is off (T22). */
	const motion = createMotion(() => stageEl);
</script>

<div class="scene-crop" data-variant={variant} style:left={variant === 'rail' ? `${-anchorX}%` : null}>
	<div
		class="scene"
		bind:this={stageEl}
		data-motion={motion.running && !still ? 'on' : 'off'}
		data-still={still ? 'true' : null}
		data-fog-only={fogDrift ? 'true' : null}
		style:background-color="#0d1214"
	>
		{#each visibleLayers as layer (layer.id)}
			<img
				class={layer.id}
				src={sceneArt(layer.src)}
				srcset={sceneSrcset(layer.srcset)}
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

		{#if variant !== 'foot'}
		{#each DISTANT_BATS.slice(0, distantBats) as bat, index (index)}
			<div
				class="bat bat-distant"
				style:--s={`${bat.size}cqw`}
				style:--top={`${bat.top}%`}
				style:--cross="18s"
				style:--delay={`${bat.delay}s`}
				style:--travel="bat-x-rtl"
				style:--bob="6px"
				style:--bob-period="3s"
				style:z-index="4"
			>
				<div class="bat-bob">
					<img src={sceneArt('06d-bat-distant.svg')} alt="" aria-hidden="true" width="1248" height="1248" decoding="async" loading="lazy" />
				</div>
			</div>
		{/each}

		{#each nearBats as id (id)}
			{@const bat = NEAR_BATS[id]}
			<div
				class="bat bat-near"
				data-bat={id}
				style:--s={`${bat.size}cqw`}
				style:--top={`${bat.top}%`}
				style:--cross={`${bat.cross}s`}
				style:--delay={`${bat.delay}s`}
				style:--travel={bat.direction === 'ltr' ? 'bat-x-ltr' : 'bat-x-rtl'}
				style:--bob={`${bat.bob}px`}
				style:--bob-period={`${bat.bobPeriod}s`}
				style:--fp={`${bat.flap}s`}
				style:z-index={bat.z}
			>
				<div class="bat-bob">
					<img class="f1" src={sceneArt('06a-bat-wings-up.svg')} alt="" aria-hidden="true" width="1248" height="1248" decoding="async" loading="lazy" />
					<img class="f2" src={sceneArt('06b-bat-wings-mid.svg')} alt="" aria-hidden="true" width="1248" height="1248" decoding="async" loading="lazy" />
					<img class="f3" src={sceneArt('06c-bat-wings-down.svg')} alt="" aria-hidden="true" width="1248" height="1248" decoding="async" loading="lazy" />
					<img class="f4" src={sceneArt('06b-bat-wings-mid.svg')} alt="" aria-hidden="true" width="1248" height="1248" decoding="async" loading="lazy" />
				</div>
			</div>
		{/each}
		{/if}
	</div>
</div>
