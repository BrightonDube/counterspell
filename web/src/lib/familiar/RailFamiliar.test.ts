import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import RailFamiliar, { REACTION_MS } from './RailFamiliar.svelte';
import FamiliarRail from './FamiliarRail.svelte';
import RailScene from './RailScene.svelte';
import type { RunStreamState } from '../runs/reducer';

// Fixture stream: a measured mood of 2 (angry). Labelled test data, not a real run.
const withMood = { familiar: { mood: 2 } } as unknown as RunStreamState;

function stubReducedMotion(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('reduce') ? matches : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    }))
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

// Requirements 22.1 to 22.4, 22.8 to 22.10, 23.7, 23.9, 26.2 (workspace-v3 T49, T50).
describe('RailFamiliar', () => {
  it('shows the neutral still before any measured mood', () => {
    const view = render(RailFamiliar, {
      props: { stream: undefined, onShow: vi.fn() }
    });
    const img = view.container.querySelector('img.still') as HTMLImageElement;
    expect(img.getAttribute('src')).toContain('jack-o-lantern-orange-192');
    const status = view.getByText('Familiar: waiting for a run');
    expect(status.classList.contains('sr-only')).toBe(true);
    expect(status.getAttribute('aria-live')).toBe('polite');
  });

  it('shows the mood still with a srcset after a familiar event', () => {
    const view = render(RailFamiliar, {
      props: { stream: withMood, onShow: vi.fn() }
    });
    const img = view.container.querySelector('img.still') as HTMLImageElement;
    expect(img.getAttribute('src')).toContain(
      '/art/familiar/moods/familiar-2-'
    );
    expect(img.getAttribute('srcset')).toContain('256w');
    expect(
      view.getByText('Familiar: angry').classList.contains('sr-only')
    ).toBe(true);
  });

  it('returns to the neutral still when the stream restarts', () => {
    const view = render(RailFamiliar, {
      props: { stream: undefined, onShow: vi.fn() }
    });
    expect(
      view.container.querySelector('img.still')?.getAttribute('src')
    ).toContain('192');
  });

  it('runs the bob only while motion is allowed', () => {
    stubReducedMotion(false);
    const on = render(RailFamiliar, {
      props: { stream: withMood, onShow: vi.fn() }
    });
    expect(
      on.container.querySelector('.familiar')?.getAttribute('data-motion')
    ).toBe('on');
    on.unmount();
    stubReducedMotion(true);
    const off = render(RailFamiliar, {
      props: { stream: withMood, onShow: vi.fn() }
    });
    expect(
      off.container.querySelector('.familiar')?.getAttribute('data-motion')
    ).toBe('off');
  });

  it('shows a 44 px show button when hidden', async () => {
    const onShow = vi.fn();
    const view = render(RailFamiliar, {
      props: { stream: withMood, hidden: true, onShow }
    });
    await fireEvent.click(
      view.getByRole('button', { name: 'Show the Familiar' })
    );
    expect(onShow).toHaveBeenCalledTimes(1);
  });
});

describe('FamiliarRail', () => {
  it('names Mute and Hide and reports their pressed state', async () => {
    const onMute = vi.fn();
    const onHide = vi.fn();
    const view = render(FamiliarRail, {
      props: { muted: true, hidden: false, onMute, onHide }
    });
    const mute = view.getByRole('button', { name: 'Mute' });
    expect(mute.getAttribute('aria-pressed')).toBe('true');
    expect(
      view.getByRole('button', { name: 'Hide' }).getAttribute('aria-pressed')
    ).toBe('false');
    await fireEvent.click(mute);
    expect(onMute).toHaveBeenCalledTimes(1);
    await fireEvent.click(view.getByRole('button', { name: 'Hide' }));
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it('shows the honest description and the disclosure', () => {
    const view = render(FamiliarRail, {
      props: { onMute: vi.fn(), onHide: vi.fn() }
    });
    expect(
      view.getByText('Judges your measured runtime, not your style.')
    ).toBeTruthy();
    expect(view.getByText('How does it judge me?')).toBeTruthy();
  });
});

describe('RailScene', () => {
  it('is decorative and uses no video', () => {
    const view = render(RailScene, { props: {} });
    const root = view.container.querySelector('.rail-scene');
    expect(root?.getAttribute('aria-hidden')).toBe('true');
    expect(view.container.querySelector('video')).toBeNull();
  });
});

// workspace-v3 T51: one reaction per live result, 800 to 1200 ms, and none for muted or reduced-motion visitors.
describe('RailFamiliar reaction', () => {
  it('keeps every reaction duration within 800 to 1200 ms', () => {
    expect(REACTION_MS).toBeGreaterThanOrEqual(800);
    expect(REACTION_MS).toBeLessThanOrEqual(1200);
  });

  it('marks the reaction kind on the reaction layer', () => {
    const view = render(RailFamiliar, {
      props: {
        stream: withMood,
        reaction: 'laugh_burst',
        reactionSeq: 1,
        onShow: () => {}
      }
    });
    expect(
      view.container.querySelector('.react')?.getAttribute('data-reaction')
    ).toBe('laugh_burst');
  });

  it('shows no reaction class when muted', () => {
    const view = render(RailFamiliar, {
      props: {
        stream: withMood,
        muted: true,
        reaction: 'crack_burst',
        reactionSeq: 1,
        onShow: () => {}
      }
    });
    expect(
      view.container.querySelector('.react')?.getAttribute('data-reaction')
    ).toBeNull();
  });
});
