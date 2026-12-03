import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import RunPipeline from './RunPipeline.svelte';
import ArtBand from './ArtBand.svelte';
import GhostEngineCard from './GhostEngineCard.svelte';
import RailFamiliar from '../familiar/RailFamiliar.svelte';
import Wraith from '../scene/Wraith.svelte';
import type { PipelineModel } from './pipeline';

// Fixture: reduced motion on, every query reports it. Labelled test data.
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

const activePipeline: PipelineModel = {
  steps: [
    {
      id: 'queued',
      label: 'Queued',
      state: 'complete',
      srLabel: 'Queued, done'
    },
    {
      id: 'preparing',
      label: 'Preparing',
      state: 'complete',
      srLabel: 'Preparing, done'
    },
    {
      id: 'running',
      label: 'Running tests',
      state: 'active',
      srLabel: 'Running tests, in progress'
    },
    { id: 'judging', label: 'Judging', state: 'inactive', srLabel: 'Judging' }
  ],
  line: null,
  duration: null
} as unknown as PipelineModel;

afterEach(() => {
  vi.unstubAllGlobals();
});

// Requirements 25.3, 25.4, 30.3 (workspace-v3 T57): with reduced motion, every loop is off and no video renders.
describe('reduced motion across workspace components', () => {
  it('turns the Familiar idle bob off', () => {
    stubReducedMotion(true);
    const view = render(RailFamiliar, {
      props: { stream: undefined, onShow: vi.fn() }
    });
    expect(
      view.container.querySelector('.familiar')?.getAttribute('data-motion')
    ).toBe('off');
  });

  it('turns the wraith float off', () => {
    stubReducedMotion(true);
    const view = render(Wraith, { props: {} });
    expect(
      view.container.querySelector('.wraith')?.getAttribute('data-motion')
    ).toBe('off');
  });

  it('gives the active pipeline step no pulse class', () => {
    stubReducedMotion(true);
    const view = render(RunPipeline, {
      props: { model: activePipeline, reducedMotion: true }
    });
    expect(view.container.querySelector('.pulse')).toBeNull();
  });

  it('renders no video in the workspace components', () => {
    stubReducedMotion(true);
    const band = render(ArtBand, {
      props: { hintsUnlocked: true, onRevealHint: vi.fn() }
    });
    expect(band.container.querySelector('video')).toBeNull();
    const card = render(GhostEngineCard, {
      props: {
        model: {
          state: 'searching',
          title: 'Ghost Engine',
          text: 'Searching.',
          input: null,
          wraith: 'pale-float'
        }
      }
    });
    expect(card.container.querySelector('video')).toBeNull();
    expect(card.container.innerHTML).not.toMatch(/\.webm|\.mp4/);
  });
});
