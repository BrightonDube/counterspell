<script lang="ts">
	// Familiar still in the rail (workspace-v3 T50). The still comes from familiarStill, so only a measured
	// `familiar` event changes it. The still crossfades over 300 ms (none under reduced motion). The idle bob
	// is 5 s, at most 4 px, and runs only while motion is allowed (data-motion).
	import { fade } from 'svelte/transition';
	import { createMotion } from '../motion/motion.svelte';
	import { familiarStill } from './familiar-still';
	import { MOOD_NAMES } from './types';
	import type { RunStreamState } from '../runs/reducer';

	let {
		stream,
		hidden = false,
		onShow
	}: {
		stream: RunStreamState | undefined;
		hidden?: boolean;
		onShow: () => void;
	} = $props();

	let root = $state<HTMLElement | undefined>();
	const motion = createMotion(() => root);

	const still = $derived(familiarStill(stream));
	const fadeMs = $derived(motion.reducedMotion ? 0 : 300);
	// The live line changes only when the mood changes, not on every stream update.
	const liveText = $derived(
		still.kind === 'mood' ? `Familiar: ${MOOD_NAMES[still.mood]}` : 'Familiar: waiting for a run'
	);
</script>

{#if hidden}
	<button type="button" class="show" onclick={onShow}>Show the Familiar</button>
{:else}
	<div class="familiar" bind:this={root} data-motion={motion.running ? 'on' : 'off'}>
		<div class="bob">
			{#key still.src}
				<img
					class="still"
					src={still.src}
					srcset={still.kind === 'mood' ? still.srcset : undefined}
					sizes="180px"
					alt=""
					aria-hidden="true"
					width="180"
					height="180"
					decoding="async"
					transition:fade={{ duration: fadeMs }}
				/>
			{/key}
		</div>
		<p class="live" aria-live="polite">{liveText}</p>
	</div>
{/if}

<style>
	.familiar {
		display: grid;
		justify-items: center;
		gap: 0.35rem;
	}
	.still {
		display: block;
		width: 180px;
		height: 180px;
		object-fit: contain;
	}
	.live {
		margin: 0;
		font-size: 0.8125rem;
		color: var(--text-muted);
	}
	.show {
		font: inherit;
		min-height: 44px;
		min-width: 44px;
		color: var(--text);
		background: var(--raised);
		border: 1px solid var(--border-strong);
		border-radius: 0.375rem;
		padding: 0.3rem 0.8rem;
		cursor: pointer;
	}
	.show:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	/* Idle bob: 5 s, at most 4 px, only while motion is allowed. */
	[data-motion='on'] .bob {
		animation: familiar-bob 5s ease-in-out infinite;
	}
	@keyframes familiar-bob {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-4px);
		}
	}
</style>
