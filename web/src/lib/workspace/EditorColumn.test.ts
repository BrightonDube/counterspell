import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import EditorColumn from './EditorColumn.svelte';

const editor = createRawSnippet(() => ({ render: () => '<div class="monaco-host">editor</div>' }));

// Requirements 13.1 to 13.8 (workspace-v3 T42): skeleton, failure with retry, save status, Ctrl+M text.
describe('EditorColumn', () => {
	it('shows the skeleton while loading and not the editor', () => {
		const view = render(EditorColumn, { props: { state: 'loading', onRetry: vi.fn(), editor } });
		expect(view.container.querySelector('.editor-skeleton')).not.toBeNull();
		expect(view.container.querySelector('.monaco-host')).toBeNull();
	});

	it('shows the editor when ready', () => {
		const view = render(EditorColumn, { props: { state: 'ready', onRetry: vi.fn(), editor } });
		expect(view.container.querySelector('.monaco-host')).not.toBeNull();
	});

	it('shows the failure in an alert and calls retry', async () => {
		const onRetry = vi.fn();
		const view = render(EditorColumn, { props: { state: 'failed', onRetry, editor } });
		expect(view.getByRole('alert').textContent).toContain('The editor could not load.');
		await fireEvent.click(view.getByRole('button', { name: 'Try again' }));
		expect(onRetry).toHaveBeenCalledTimes(1);
	});

	it('shows the save status text and the Ctrl+M description', () => {
		const view = render(EditorColumn, {
			props: { state: 'ready', saveStatus: 'Saved in this browser.', onRetry: vi.fn(), editor }
		});
		expect(view.getByText('Saved in this browser.')).toBeTruthy();
		expect(view.getByText('Press Ctrl+M to move focus out of the editor.')).toBeTruthy();
	});
});
