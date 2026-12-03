import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import RunPipeline from './RunPipeline.svelte';
import type { PipelineModel, PipelineStep, StepState } from './pipeline';

function model(
  states: [StepState, StepState, StepState, StepState],
  extra: Partial<PipelineModel> = {}
): PipelineModel {
  const ids = ['queued', 'preparing', 'running', 'judging'] as const;
  const labels = ['Queued', 'Preparing', 'Running tests', 'Judging'];
  const steps = ids.map((id, i): PipelineStep => ({
    id,
    label: labels[i],
    state: states[i],
    srLabel: `${labels[i]} step`
  })) as unknown as PipelineModel['steps'];
  return { steps, line: null, duration: null, ...extra };
}

// Requirement 14.1, 14.7, 14.9, 14.10, 17.5, 25.4 (workspace-v3 T43)
describe('RunPipeline', () => {
  it('renders four labelled steps', () => {
    const { container } = render(RunPipeline, {
      props: { model: model(['complete', 'complete', 'active', 'inactive']) }
    });
    expect(container.querySelectorAll('li')).toHaveLength(4);
  });

  it('pulses the active step only when motion is allowed', () => {
    const m = model(['complete', 'active', 'inactive', 'inactive']);
    const moving = render(RunPipeline, {
      props: { model: m, reducedMotion: false }
    });
    expect(moving.container.querySelector('.pulse')).not.toBeNull();
    moving.unmount();
    const still = render(RunPipeline, {
      props: { model: m, reducedMotion: true }
    });
    expect(still.container.querySelector('.pulse')).toBeNull();
  });

  it('shows the duration only when the model has one', () => {
    const withDuration = render(RunPipeline, {
      props: {
        model: model(['complete', 'complete', 'complete', 'complete'], {
          duration: '1.4 s'
        })
      }
    });
    expect(withDuration.getByText('1.4 s')).toBeTruthy();
    withDuration.unmount();
    const without = render(RunPipeline, {
      props: { model: model(['complete', 'complete', 'complete', 'complete']) }
    });
    expect(without.queryByText(/\d\.\d s/)).toBeNull();
  });

  it('shows the reconnect line only while reconnecting', () => {
    const m = model(['complete', 'active', 'inactive', 'inactive']);
    const off = render(RunPipeline, {
      props: { model: m, reconnecting: false }
    });
    expect(off.queryByText(/Reconnecting/)).toBeNull();
    off.unmount();
    const on = render(RunPipeline, { props: { model: m, reconnecting: true } });
    expect(on.getByText(/Reconnecting/)).toBeTruthy();
  });

  it('marks a stopped step with the stop icon', () => {
    const { container } = render(RunPipeline, {
      props: { model: model(['complete', 'stopped', 'inactive', 'inactive']) }
    });
    expect(
      container
        .querySelector('li[data-state="stopped"] svg')
        ?.getAttribute('data-shape')
    ).toBe('square');
  });
});
