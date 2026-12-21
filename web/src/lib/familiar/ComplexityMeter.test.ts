import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import ComplexityMeter from './ComplexityMeter.svelte';
import { meterModel } from './complexity-meter';

// Requirements 24.1 to 24.6 (workspace-v3 T53)
describe('ComplexityMeter', () => {
  it('shows "Not measured yet" with no marker when no fact exists', () => {
    const { getByText, container } = render(ComplexityMeter, {
      props: { model: meterModel(undefined) }
    });
    expect(getByText('Not measured yet')).toBeTruthy();
    expect(container.querySelector('[data-marker="measured"]')).toBeNull();
  });

  it('draws a filled measured marker at high confidence', () => {
    const model = meterModel({
      measuredClass: 'n',
      confidence: 'high',
      reference: 'n',
      ratioVsBaseline: 1
    });
    const { container } = render(ComplexityMeter, { props: { model } });
    const marker = container.querySelector('[data-marker="measured"]');
    expect(marker?.getAttribute('data-hollow')).toBe('false');
  });

  it('draws a hollow marker at low confidence', () => {
    const model = meterModel({
      measuredClass: 'n^2',
      confidence: 'low',
      reference: 'n',
      ratioVsBaseline: null
    });
    const { container } = render(ComplexityMeter, { props: { model } });
    expect(
      container
        .querySelector('[data-marker="measured"]')
        ?.getAttribute('data-hollow')
    ).toBe('true');
  });
});
