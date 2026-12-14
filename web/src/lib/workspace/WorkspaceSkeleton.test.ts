// workspace-v3 T34: the loading placeholder keeps the workspace shape (Requirement 7.1).
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import WorkspaceSkeleton from './WorkspaceSkeleton.svelte';

afterEach(() => cleanup());

describe('WorkspaceSkeleton', () => {
  it('announces the loading state in one status region', () => {
    render(WorkspaceSkeleton);
    expect(
      screen.getByRole('status', { name: 'Loading problem' })
    ).toBeTruthy();
  });

  it('draws placeholder boxes for the toolbar, pane, editor and rail', () => {
    const { container } = render(WorkspaceSkeleton);
    for (const region of ['toolbar', 'pane', 'editor', 'rail']) {
      const area = container.querySelector(`.${region}`);
      expect(area, region).not.toBeNull();
      expect(
        area?.querySelectorAll('.skeleton-box').length,
        region
      ).toBeGreaterThanOrEqual(1);
    }
  });
});
