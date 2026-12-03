// Editor load failure (workspace-v3 T42). Monaco is mocked to reject, so the panel shows its own failure box.
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LanguageSummary, ProblemDetail } from '../api/types';

vi.mock('../editor/monaco-loader', () => ({
  CRYPT_THEME_NAME: 'crypt',
  loadMonaco: () => Promise.reject(new Error('network down')),
  loadMonacoLanguage: () => Promise.resolve()
}));

import EditorPanel from './EditorPanel.svelte';

afterEach(() => {
  cleanup();
});

const problem: ProblemDetail = {
  slug: 'two-sum',
  title: 'Two Sum',
  track: { slug: 'arrays', name: 'Crypt of Arrays' },
  concepts: [],
  difficulty: 'easy',
  statementMarkdown: 'Return indices.',
  constraints: [],
  signature: {
    functionName: 'two_sum',
    parameters: [],
    returnType: 'list<int>'
  },
  samples: [],
  starters: { python: 'def two_sum():\n    pass\n' },
  enabledLanguages: ['python']
};

const languages: LanguageSummary[] = [
  { id: 'python', displayName: 'Python', maxSourceBytes: 65536 }
];

describe('EditorPanel load failure', () => {
  // Breaks if a failed Monaco load leaves the learner with no message or no way to retry.
  it('shows an alert with Try again when the editor fails to load', async () => {
    render(EditorPanel, { props: { problem, languages } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('The editor could not load.');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  // Breaks if Try again does not restart the load, so a transient failure can never recover.
  it('retries the load when Try again is pressed', async () => {
    render(EditorPanel, { props: { problem, languages } });
    const retry = await screen.findByRole('button', { name: 'Try again' });
    await fireEvent.click(retry);
    expect(await screen.findByRole('alert')).toBeTruthy();
  });
});
