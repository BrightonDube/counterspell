// dashboard-grimoire-v3 T58-T59 (Requirements 17.1, 17.3-17.5, 16.4, 15.10, 17.9, 17.10, 4.6, 18.5).
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GrimoireToolbar from './GrimoireToolbar.svelte';
import { DEFAULT_FILTERS, activeChips, type FilterState } from './filters';

afterEach(() => cleanup());

const schools = [{ slug: 'arrays', name: 'Arrays', solved: 0, total: 2 }];
const topics = [{ slug: 'hash-maps', name: 'Hash maps', count: 2 }];
const names = {
	schoolName: (slug: string) => (slug === 'arrays' ? 'Arrays' : slug),
	topicName: (slug: string) => (slug === 'hash-maps' ? 'Hash maps' : slug)
};

function props(filters: FilterState, overrides: Partial<{ signedIn: boolean; matchCount: number; onChange: (f: FilterState) => void }> = {}) {
	return {
		filters,
		onChange: overrides.onChange ?? (() => {}),
		schools,
		topics,
		chips: activeChips(filters, names),
		matchCount: overrides.matchCount ?? 12,
		signedIn: overrides.signedIn ?? true
	};
}

describe('GrimoireToolbar controls', () => {
	it('labels the search, difficulty, status, school and topic controls', () => {
		render(GrimoireToolbar, { props: props(DEFAULT_FILTERS) });
		expect(screen.getByLabelText('Search spells')).toBeTruthy();
		expect(screen.getByLabelText('Difficulty')).toBeTruthy();
		expect(screen.getByLabelText('Status')).toBeTruthy();
		expect(screen.getByLabelText('School')).toBeTruthy();
		expect(screen.getByLabelText('Add topic')).toBeTruthy();
	});

	it('disables the status filter for an anonymous caller with the reason', () => {
		render(GrimoireToolbar, { props: props(DEFAULT_FILTERS, { signedIn: false }) });
		const status = screen.getByLabelText('Status') as HTMLSelectElement;
		expect(status.disabled).toBe(true);
		expect(status.getAttribute('aria-describedby')).toBe('status-reason');
		expect(screen.getByText('Sign in to filter by progress')).toBeTruthy();
	});

	it('writes a new filter state when the difficulty changes', async () => {
		const onChange = vi.fn();
		render(GrimoireToolbar, { props: props(DEFAULT_FILTERS, { onChange }) });
		await fireEvent.change(screen.getByLabelText('Difficulty'), { target: { value: 'hard' } });
		expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_FILTERS, difficulty: 'hard' });
	});
});

describe('GrimoireToolbar chips and count', () => {
	it('gives each chip a remove button with its accessible name', () => {
		const filters: FilterState = { ...DEFAULT_FILTERS, difficulty: 'easy' };
		render(GrimoireToolbar, { props: props(filters) });
		expect(screen.getByRole('button', { name: 'Remove filter: Difficulty: Easy' })).toBeTruthy();
	});

	it('shows Clear all only when a chip exists', () => {
		const { unmount } = render(GrimoireToolbar, { props: props(DEFAULT_FILTERS) });
		expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();
		unmount();
		render(GrimoireToolbar, { props: props({ ...DEFAULT_FILTERS, search: 'x' }) });
		expect(screen.getByRole('button', { name: 'Clear all' })).toBeTruthy();
	});

	it('reports the match count in a status region', () => {
		render(GrimoireToolbar, { props: props(DEFAULT_FILTERS, { matchCount: 12 }) });
		const status = screen.getByRole('status');
		expect(status.textContent).toBe('12 matching spells');
	});

	it('clears all filters when Clear all is pressed', async () => {
		const onChange = vi.fn();
		render(GrimoireToolbar, { props: props({ ...DEFAULT_FILTERS, school: 'arrays' }, { onChange }) });
		await fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
		expect(onChange).toHaveBeenCalledWith(DEFAULT_FILTERS);
	});
});
