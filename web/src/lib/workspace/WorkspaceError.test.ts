// workspace-v3 T34: the error state for the problem workspace (Requirements 7.2 to 7.4).
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import WorkspaceError from './WorkspaceError.svelte';

afterEach(() => cleanup());

describe('WorkspaceError', () => {
  it('shows the fixed not-found line with a link back to the list', () => {
    render(WorkspaceError, { props: { notFound: true } });
    expect(screen.getByRole('alert').textContent).toContain(
      'This spell is not in the Grimoire.'
    );
    expect(
      screen
        .getByRole('link', { name: 'Back to the problem list' })
        .getAttribute('href')
    ).toBe('/problems');
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('shows the plain message and a retry button that calls onretry', async () => {
    const onretry = vi.fn();
    render(WorkspaceError, {
      props: {
        message: 'The workspace could not load. Try again later.',
        onretry
      }
    });
    expect(screen.getByRole('alert').textContent).toContain(
      'The workspace could not load.'
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onretry).toHaveBeenCalledTimes(1);
  });

  it('renders a message as text, not as HTML', () => {
    render(WorkspaceError, {
      props: { message: '<img src=x onerror=alert(1)>' }
    });
    expect(document.querySelector('img')).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain(
      '<img src=x onerror=alert(1)>'
    );
  });
});
