<script lang="ts">
	// dashboard-grimoire-v3 T58-T59: the Grimoire filter toolbar (Requirements 17.1, 17.3-17.5, 16.4, 3.2, 15.10,
	// 17.9, 17.10, 4.6, 18.5). Every control writes a new FilterState through `onChange`. The page owns the state.
	import type { SchoolSummary, TopicCount } from './catalogue-view';
	import { removeChip, clearAll, type ChipKey, type DifficultyFilter, type FilterChip, type FilterState, type StatusFilter } from './filters';
	import FilterChips from './FilterChips.svelte';

	let {
		filters,
		onChange,
		schools,
		topics,
		chips,
		matchCount,
		signedIn
	}: {
		filters: FilterState;
		onChange: (next: FilterState) => void;
		schools: SchoolSummary[];
		topics: TopicCount[];
		chips: FilterChip[];
		matchCount: number;
		signedIn: boolean;
	} = $props();

	const statusReason = 'Sign in to filter by progress';
	const availableTopics = $derived(topics.filter((t) => !filters.topics.includes(t.slug)));

	function setSearch(value: string) {
		onChange({ ...filters, search: value });
	}

	function setDifficulty(value: string) {
		onChange({ ...filters, difficulty: value as DifficultyFilter });
	}

	function setStatus(value: string) {
		onChange({ ...filters, status: value as StatusFilter });
	}

	function setSchool(value: string) {
		onChange({ ...filters, school: value === '' ? null : value });
	}

	function addTopic(value: string) {
		if (value === '' || filters.topics.includes(value)) return;
		onChange({ ...filters, topics: [...filters.topics, value] });
	}

	function remove(key: ChipKey) {
		onChange(removeChip(filters, key));
	}

	function reset() {
		onChange(clearAll());
	}
</script>

<div class="toolbar">
	<div class="controls">
		<label class="field search">
			<span class="field-label">Search spells</span>
			<input
				id="grimoire-search"
				type="search"
				class="control focus-candle"
				value={filters.search}
				oninput={(event) => setSearch(event.currentTarget.value)}
				placeholder="Title, school or topic"
			/>
		</label>

		<label class="field">
			<span class="field-label">Difficulty</span>
			<select class="control focus-candle" value={filters.difficulty} onchange={(event) => setDifficulty(event.currentTarget.value)}>
				<option value="all">All</option>
				<option value="easy">Easy</option>
				<option value="medium">Medium</option>
				<option value="hard">Hard</option>
			</select>
		</label>

		<label class="field">
			<span class="field-label">Status</span>
			<select
				class="control focus-candle"
				value={filters.status}
				disabled={!signedIn}
				aria-describedby={signedIn ? undefined : 'status-reason'}
				onchange={(event) => setStatus(event.currentTarget.value)}
			>
				<option value="any">Any</option>
				<option value="unsolved">Unsolved</option>
				<option value="solved">Solved</option>
			</select>
			{#if !signedIn}
				<span id="status-reason" class="field-note">{statusReason}</span>
			{/if}
		</label>

		<label class="field">
			<span class="field-label">School</span>
			<select class="control focus-candle" value={filters.school ?? ''} onchange={(event) => setSchool(event.currentTarget.value)}>
				<option value="">All schools</option>
				{#each schools as school (school.slug)}
					<option value={school.slug}>{school.name}</option>
				{/each}
			</select>
		</label>

		<label class="field">
			<span class="field-label">Add topic</span>
			<select class="control focus-candle" value="" onchange={(event) => addTopic(event.currentTarget.value)}>
				<option value="">Choose a topic</option>
				{#each availableTopics as topic (topic.slug)}
					<option value={topic.slug}>{topic.name}</option>
				{/each}
			</select>
		</label>
	</div>

	<div class="summary">
		<p class="match-count" role="status">{matchCount} matching spells</p>
		<FilterChips {chips} onRemove={remove} onClearAll={reset} />
	</div>
</div>

<style>
	.toolbar {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: flex-end;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 9rem;
	}

	.field.search {
		flex: 1 1 16rem;
	}

	.field-label {
		font-size: 0.75rem;
		line-height: 1rem;
		color: var(--text-muted);
	}

	.field-note {
		font-size: 0.75rem;
		line-height: 1rem;
		color: var(--text-subtle);
	}

	.control {
		min-height: 44px;
		padding: 0.5rem 0.75rem;
		border-radius: 0.5rem;
		border: 1px solid var(--border-strong);
		background: var(--raised);
		color: var(--text);
		font-size: 0.875rem;
	}

	.control:disabled {
		color: var(--text-subtle);
	}

	.summary {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
		justify-content: space-between;
	}

	.match-count {
		font-family: var(--font-mono);
		font-size: 0.8125rem;
		color: var(--text-muted);
	}
</style>
