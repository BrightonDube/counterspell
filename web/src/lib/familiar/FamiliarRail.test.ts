import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import FamiliarRail from './FamiliarRail.svelte';
import type { SpeechResult } from '../api/familiar';

// Fixture speech: labelled test data, not a real model response.
const aiHint: SpeechResult = {
  kind: 'ready',
  label: 'AI hint',
  text: 'The nested scan is what makes it quadratic.',
  sentToProvider: true
};
const unavailable: SpeechResult = {
  kind: 'unavailable',
  text: 'The Familiar cannot speak right now.'
};

// Requirements 23.1 to 23.7 (workspace-v3 T52, rail part).
describe('FamiliarRail speech states', () => {
  it('shows the invitation before a finished run', () => {
    const view = render(FamiliarRail, {
      props: { onMute: vi.fn(), onHide: vi.fn() }
    });
    expect(
      view.getByText("Run your code and I'll judge how it scales.")
    ).toBeTruthy();
  });

  it('hides the invitation once a run has finished', () => {
    const view = render(FamiliarRail, {
      props: { runFinished: true, onMute: vi.fn(), onHide: vi.fn() }
    });
    expect(
      view.queryByText("Run your code and I'll judge how it scales.")
    ).toBeNull();
  });

  it('shows a skeleton and no bubble while a request is in flight', () => {
    const view = render(FamiliarRail, {
      props: {
        runFinished: true,
        speechPending: true,
        onMute: vi.fn(),
        onHide: vi.fn()
      }
    });
    expect(view.container.querySelector('.skeleton')).not.toBeNull();
    expect(view.queryByRole('status')).toBeNull();
  });

  it('labels a ready AI hint', () => {
    const view = render(FamiliarRail, {
      props: {
        runFinished: true,
        speech: aiHint,
        onMute: vi.fn(),
        onHide: vi.fn()
      }
    });
    expect(view.getByText('AI hint:')).toBeTruthy();
    expect(
      view.getByText('The nested scan is what makes it quadratic.')
    ).toBeTruthy();
  });

  it('shows the fixed unavailable line on failure', () => {
    const view = render(FamiliarRail, {
      props: {
        runFinished: true,
        speech: unavailable,
        onMute: vi.fn(),
        onHide: vi.fn()
      }
    });
    expect(view.getByText('The Familiar cannot speak right now.')).toBeTruthy();
  });

  it('reports the mute and hide state with aria-pressed and calls the handlers', async () => {
    const onMute = vi.fn();
    const onHide = vi.fn();
    const view = render(FamiliarRail, {
      props: { muted: true, hidden: false, onMute, onHide }
    });
    const mute = view.getByRole('button', { name: 'Mute' });
    expect(mute.getAttribute('aria-pressed')).toBe('true');
    await fireEvent.click(mute);
    await fireEvent.click(view.getByRole('button', { name: 'Hide' }));
    expect(onMute).toHaveBeenCalledTimes(1);
    expect(onHide).toHaveBeenCalledTimes(1);
  });
});
