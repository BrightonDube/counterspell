import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, tick } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import EditorColumn from './EditorColumn.svelte';

const editor = createRawSnippet(() => ({
  render: () => '<div class="monaco-host">editor</div>'
}));

// Requirements 13.1 to 13.8 (workspace-v3 T42): skeleton, failure with retry, save status, Ctrl+M text.
describe('EditorColumn', () => {
  it('shows the skeleton while loading and not the editor', () => {
    const view = render(EditorColumn, {
      props: { state: 'loading', onRetry: vi.fn(), editor }
    });
    expect(view.container.querySelector('.editor-skeleton')).not.toBeNull();
    expect(view.container.querySelector('.monaco-host')).toBeNull();
  });

  it('shows the editor when ready', () => {
    const view = render(EditorColumn, {
      props: { state: 'ready', onRetry: vi.fn(), editor }
    });
    expect(view.container.querySelector('.monaco-host')).not.toBeNull();
  });

  it('shows the failure in an alert and calls retry', async () => {
    const onRetry = vi.fn();
    const view = render(EditorColumn, {
      props: { state: 'failed', onRetry, editor }
    });
    expect(view.getByRole('alert').textContent).toContain(
      'The editor could not load.'
    );
    await fireEvent.click(view.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the save status text and the Ctrl+M description', () => {
    const view = render(EditorColumn, {
      props: {
        state: 'ready',
        saveStatus: 'Saved in this browser.',
        onRetry: vi.fn(),
        editor
      }
    });
    expect(view.getByText('Saved in this browser.')).toBeTruthy();
    expect(
      view.getByText('Press Ctrl+M to move focus out of the editor.')
    ).toBeTruthy();
  });
});

// Requirements 17.1 to 17.6 (workspace-v3 T47): request failures in the editor column. Drafts are not touched here.
describe('EditorColumn request failures', () => {
  it('shows the network failure with Try again that resends', async () => {
    const onRequestRetry = vi.fn();
    const view = render(EditorColumn, {
      props: {
        state: 'ready',
        requestFailure: 'network',
        onRetry: vi.fn(),
        onRequestRetry,
        editor
      }
    });
    expect(view.getByRole('alert').textContent).toContain(
      'Your run could not be sent.'
    );
    await fireEvent.click(view.getByRole('button', { name: 'Try again' }));
    expect(onRequestRetry).toHaveBeenCalledTimes(1);
  });

  it('counts down a 429 wait and enables Try again only after it ends', async () => {
    vi.useFakeTimers();
    try {
      const onRequestRetry = vi.fn();
      const view = render(EditorColumn, {
        props: {
          state: 'ready',
          requestFailure: 'rate-limited',
          retryAfterSeconds: 3,
          onRetry: vi.fn(),
          onRequestRetry,
          editor
        }
      });
      await tick();
      expect(view.getByRole('alert').textContent).toContain(
        'Too many runs. Try again in 3 s.'
      );
      const button = view.getByRole('button', {
        name: 'Try again'
      }) as HTMLButtonElement;
      expect(button.disabled).toBe(true);
      vi.advanceTimersByTime(3000);
      await tick();
      expect(view.getByRole('alert').textContent).toContain(
        'Try again in 0 s.'
      );
      expect(button.disabled).toBe(false);
      await fireEvent.click(button);
      expect(onRequestRetry).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('states the about 30 s fallback when no wait is given', async () => {
    vi.useFakeTimers();
    try {
      const view = render(EditorColumn, {
        props: {
          state: 'ready',
          requestFailure: 'rate-limited',
          onRetry: vi.fn(),
          editor
        }
      });
      await tick();
      expect(view.getByRole('alert').textContent).toContain(
        'Try again in about 30 s.'
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows a sign-in link for 401', () => {
    const view = render(EditorColumn, {
      props: {
        state: 'ready',
        requestFailure: 'unauthorized',
        onRetry: vi.fn(),
        editor
      }
    });
    expect(
      view.getByRole('link', { name: 'Sign in' }).getAttribute('href')
    ).toBe('/login');
  });

  it('reloads the result and never starts a run from the reload button', async () => {
    const onReload = vi.fn();
    const onRequestRetry = vi.fn();
    const view = render(EditorColumn, {
      props: {
        state: 'ready',
        requestFailure: 'result',
        onRetry: vi.fn(),
        onReload,
        onRequestRetry,
        editor
      }
    });
    expect(view.getByRole('alert').textContent).toContain(
      'The result could not be loaded.'
    );
    await fireEvent.click(view.getByRole('button', { name: 'Reload result' }));
    expect(onReload).toHaveBeenCalledTimes(1);
    expect(onRequestRetry).not.toHaveBeenCalled();
  });
});
