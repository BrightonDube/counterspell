// Console count badge and truncation note (workspace-v3 T46). Each test names the break it catches.
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import ConsolePanel from './ConsolePanel.svelte';
import type { ConsoleEntry } from './console-view';

afterEach(() => cleanup());

describe('ConsolePanel count and truncation', () => {
  // Breaks if the count is only visual, so a screen reader or a test cannot read how many blocks exist.
  it('shows the number of console blocks as text', () => {
    const entries: ConsoleEntry[] = [
      { id: 'a', heading: 'Sample 1 output', text: 'x' },
      { id: 'b', heading: 'Sample 2 output', text: 'y' }
    ];
    render(ConsolePanel, {
      props: { entries, open: false, onToggle: () => {} }
    });
    expect(screen.getByTestId('console-count').textContent).toBe('2');
  });

  // Breaks if a capped block shows no note, so the learner would think the output is complete.
  it('explains when a block was shortened at the display limit', () => {
    const entries: ConsoleEntry[] = [
      { id: 'a', heading: 'Sample 1 output', text: 'abc… (truncated)' }
    ];
    render(ConsolePanel, {
      props: { entries, open: true, onToggle: () => {} }
    });
    expect(
      screen.getByText(
        'Output is shortened at the display limit. The full text is not shown.'
      )
    ).toBeTruthy();
  });

  // Breaks if the note shows for ordinary output, which would make every run look cut off.
  it('shows no truncation note for short output', () => {
    const entries: ConsoleEntry[] = [
      { id: 'a', heading: 'Sample 1 output', text: 'ok' }
    ];
    render(ConsolePanel, {
      props: { entries, open: true, onToggle: () => {} }
    });
    expect(screen.queryByText(/shortened at the display limit/)).toBeNull();
  });
});
