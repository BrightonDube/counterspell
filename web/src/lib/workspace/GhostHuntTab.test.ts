import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import GhostHuntTab from './GhostHuntTab.svelte';
import type { GhostView } from '../ghost/types';

// Fixture ghost: labelled test data, not a real engine result. The shape is cast because only the input matters here.
const found = {
  kind: 'wrong',
  input: { nums: [0, 0], target: 0 },
  expected: [0, 1],
  got: [0, 0],
  explanation: 'You returned [0, 0]; expected [0, 1].',
  budgetExhausted: false,
  shrink: { steps: [], total: 0 },
  provenance: {},
  autopsy: {
    explanation: 'You returned [0, 0]; expected [0, 1].',
    differences: [],
    differencesTruncated: false,
    conceptTags: [],
    authoredMistake: null
  }
} as unknown as GhostView;

// Requirements 20.4, 20.5, 20.6 (workspace-v3 T48, hunt tab part).
describe('GhostHuntTab', () => {
  afterEach(() => cleanup());

  it('shows a fixed line and no ghost values when the ghost is malformed', () => {
    const view = render(GhostHuntTab, {
      props: { status: 'accepted', ghost: found, ghostError: 'malformed' }
    });
    expect(
      view.getByText('The ghost result was malformed and is not shown.')
    ).toBeTruthy();
    expect(
      view.queryByRole('button', { name: 'Run with this input' })
    ).toBeNull();
    expect(view.container.textContent ?? '').not.toContain('[0, 0]');
  });

  it('runs the stored ghost input as plain text on request', async () => {
    const onRunInput = vi.fn();
    const view = render(GhostHuntTab, {
      props: { status: 'accepted', ghost: found, onRunInput }
    });
    await fireEvent.click(
      view.getByRole('button', { name: 'Run with this input' })
    );
    expect(onRunInput).toHaveBeenCalledTimes(1);
    expect(onRunInput.mock.calls[0][0]).toContain('nums');
  });

  it('offers no run button when there is no ghost', () => {
    const view = render(GhostHuntTab, {
      props: { status: 'accepted', ghost: null, onRunInput: vi.fn() }
    });
    expect(
      view.queryByRole('button', { name: 'Run with this input' })
    ).toBeNull();
  });

  it('never says the ghost is the smallest possible input', () => {
    const view = render(GhostHuntTab, {
      props: { status: 'accepted', ghost: found, onRunInput: vi.fn() }
    });
    expect((view.container.textContent ?? '').toLowerCase()).not.toContain(
      'smallest possible'
    );
  });
});
