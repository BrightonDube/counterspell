import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import WorkspaceToolbar from './WorkspaceToolbar.svelte';
import type { LanguageSummary } from '../api/types';
import type { RunGate } from './run-gate';

const languages: LanguageSummary[] = [
  { id: 'python', displayName: 'Python', maxSourceBytes: 65536 },
  { id: 'javascript', displayName: 'JavaScript', maxSourceBytes: 65536 }
];

function setup(gate: RunGate) {
  const onRun = vi.fn();
  const onSubmit = vi.fn();
  const onLanguage = vi.fn();
  const view = render(WorkspaceToolbar, {
    props: {
      trackName: 'Crypt of Arrays',
      title: 'Two Sum',
      languages,
      language: 'python',
      gate,
      onLanguage,
      onRun,
      onSubmit
    }
  });
  return { view, onRun, onSubmit, onLanguage };
}

// Requirements 12.1, 12.2, 12.4, 12.5, 12.6, 12.7, 12.8: breadcrumb, offered languages, shortcuts and gate reasons.
describe('WorkspaceToolbar', () => {
  it('shows the breadcrumb with a link back to the Grimoire', () => {
    const { view } = setup({ enabled: true, reason: null });
    const link = view.getByRole('link', { name: 'Grimoire' });
    expect(link.getAttribute('href')).toBe('/problems');
    expect(view.container.textContent).toContain('Crypt of Arrays');
    expect(view.container.textContent).toContain('Two Sum');
  });

  it('offers only the languages it is given, in order', () => {
    const { view } = setup({ enabled: true, reason: null });
    const options = [...view.container.querySelectorAll('option')].map(
      (o) => o.textContent
    );
    expect(options).toEqual(['Python', 'JavaScript']);
  });

  it('declares the keyboard shortcuts on both buttons', () => {
    const { view } = setup({ enabled: true, reason: null });
    const run = view.getByRole('button', { name: 'Run' });
    const submit = view.getByRole('button', { name: 'Submit' });
    expect(run.getAttribute('aria-keyshortcuts')).toBe('Control+Enter');
    expect(submit.getAttribute('aria-keyshortcuts')).toBe(
      'Control+Shift+Enter'
    );
  });

  it('disables both buttons and shows the gate reason', () => {
    const { view } = setup({
      enabled: false,
      reason: 'The editor is still loading'
    });
    expect(
      (view.getByRole('button', { name: 'Run' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (view.getByRole('button', { name: 'Submit' }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(view.getByRole('status').textContent).toContain(
      'The editor is still loading'
    );
  });

  it('ignores Ctrl+Enter and Ctrl+Shift+Enter while the gate is closed', async () => {
    const { onRun, onSubmit } = setup({
      enabled: false,
      reason: 'Run in progress'
    });
    await fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    await fireEvent.keyDown(window, {
      key: 'Enter',
      ctrlKey: true,
      shiftKey: true
    });
    expect(onRun).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('runs on Ctrl+Enter and submits on Ctrl+Shift+Enter when the gate is open', async () => {
    const { onRun, onSubmit } = setup({ enabled: true, reason: null });
    await fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    await fireEvent.keyDown(window, {
      key: 'Enter',
      ctrlKey: true,
      shiftKey: true
    });
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
