import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import GhostEngineCard from './GhostEngineCard.svelte';
import type { GhostCardModel } from './ghost-card';

// Fixture models: labelled test data, not a real ghost result.
const sleeping: GhostCardModel = {
  state: 'sleeping',
  title: 'Ghost Engine',
  text: 'The Ghost Engine wakes when a run fails.',
  input: null,
  wraith: 'pale'
};
const found: GhostCardModel = {
  state: 'found',
  title: 'Ghost Engine',
  text: 'Counterexample found.',
  input: 'nums = [0, 0]\ntarget = 0',
  wraith: 'pale'
};

// Requirements 20.1 to 20.8 (workspace-v3 T48, card part).
describe('GhostEngineCard', () => {
  it('shows the sleeping sentence and no input', () => {
    const view = render(GhostEngineCard, { props: { model: sleeping } });
    expect(
      view.getByText('The Ghost Engine wakes when a run fails.')
    ).toBeTruthy();
    expect(view.container.querySelector('pre.input')).toBeNull();
  });

  it('shows the ghost input as plain text when found', () => {
    const view = render(GhostEngineCard, { props: { model: found } });
    const pre = view.container.querySelector('pre.input');
    expect(pre?.textContent).toBe('nums = [0, 0]\ntarget = 0');
  });

  it('opens the hunt tab and runs the stored input from the found state', async () => {
    const onOpenHunt = vi.fn();
    const onRunInput = vi.fn();
    const view = render(GhostEngineCard, {
      props: { model: found, onOpenHunt, onRunInput }
    });
    await fireEvent.click(
      view.getByRole('button', { name: 'Open the Ghost hunt tab' })
    );
    await fireEvent.click(
      view.getByRole('button', { name: 'Run with this input' })
    );
    expect(onOpenHunt).toHaveBeenCalledTimes(1);
    expect(onRunInput).toHaveBeenCalledWith('nums = [0, 0]\ntarget = 0');
  });

  it('shows the malformed message and no ghost values', () => {
    const view = render(GhostEngineCard, {
      props: { model: found, malformed: true }
    });
    expect(view.getByRole('alert').textContent).toContain(
      'The ghost result was malformed and is not shown.'
    );
    expect(view.container.querySelector('pre.input')).toBeNull();
  });

  it('never uses the phrase smallest possible in its own text', () => {
    const view = render(GhostEngineCard, { props: { model: found } });
    expect(view.container.textContent).not.toContain('smallest possible');
  });

  // workspace-v3 T48: the wraith floats only while searching and only when motion is allowed.
  it('keeps the wraith still under reduced motion while searching', () => {
    const searching: GhostCardModel = {
      ...sleeping,
      state: 'searching',
      text: 'Searching.',
      wraith: 'pale-float'
    };
    const view = render(GhostEngineCard, {
      props: { model: searching, reducedMotion: true }
    });
    expect(view.container.querySelector('.wraith')).toBeNull();
    expect(
      view.container.querySelector('img[src$="wraith-pale.webp"]')
    ).toBeTruthy();
  });

  it('floats the wraith while searching when motion is allowed', () => {
    const searching: GhostCardModel = {
      ...sleeping,
      state: 'searching',
      text: 'Searching.',
      wraith: 'pale-float'
    };
    const view = render(GhostEngineCard, {
      props: { model: searching, reducedMotion: false }
    });
    expect(view.container.querySelector('.wraith')).not.toBeNull();
  });

  // workspace-v3 T48: "Counterexample found" offers the Ghost hunt tab.
  it('calls onOpenHunt from the found state', async () => {
    const onOpenHunt = vi.fn();
    const view = render(GhostEngineCard, {
      props: { model: found, onOpenHunt }
    });
    await fireEvent.click(
      view.getByRole('button', { name: 'Open the Ghost hunt tab' })
    );
    expect(onOpenHunt).toHaveBeenCalledTimes(1);
  });
});
