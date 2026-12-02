<script lang="ts">
	// Editor column (workspace-v3 T42). Shows the skeleton while Monaco loads, the editor when it is ready, and a
	// failure box with Try again when it fails. The draft lives in draft-store.ts, outside this component, so a
	// failure never clears the learner's code.
	import type { Snippet } from 'svelte';
	import EditorSkeleton from './EditorSkeleton.svelte';

	let {
		state,
		saveStatus = '',
		onRetry,
		editor
	}: {
		state: 'loading' | 'ready' | 'failed';
		saveStatus?: string;
		onRetry: () => void;
		editor: Snippet;
	} = $props();
</script>

<div class="editor-column">
	{#if state === 'loading'}
		<EditorSkeleton />
	{:else if state === 'failed'}
		<div class="failed" role="alert">
			<p>The editor could not load.</p>
			<p class="note">Your code is still saved in this browser.</p>
			<button type="button" onclick={onRetry}>Try again</button>
		</div>
	{:else}
		{@render editor()}
	{/if}

	<p class="status" aria-live="polite">{saveStatus}</p>
	<p id="editor-shortcuts" class="shortcut">Press Ctrl+M to move focus out of the editor.</p>
</div>

<style>
	.editor-column {
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		gap: 0.4rem;
		background: var(--bg);
		color: var(--text);
		font-family: var(--font-sans, Geist, sans-serif);
		font-size: 0.8125rem;
	}
	.failed {
		display: grid;
		gap: 0.4rem;
		justify-items: start;
		padding: 1rem;
		border: 1px solid var(--danger);
		background: var(--danger-bg);
		border-radius: 0.5rem;
	}
	.failed p {
		margin: 0;
	}
	.note,
	.status,
	.shortcut {
		color: var(--text-muted);
		margin: 0;
	}
	button {
		font: inherit;
		font-weight: 600;
		color: var(--text);
		background: var(--raised);
		border: 1px solid var(--border-strong);
		border-radius: 0.375rem;
		padding: 0.35rem 0.9rem;
		cursor: pointer;
	}
	button:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
</style>
