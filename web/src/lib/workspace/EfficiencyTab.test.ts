import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import EfficiencyTab from './EfficiencyTab.svelte';
import type { EfficiencyModel } from './efficiency-view';

// Fixture models: labelled test data, not a real measurement.
const measured: EfficiencyModel = {
  kind: 'measured',
  text: 'Measured on Submit.',
  points: [
    { n: 256, median: '1.2 µs' },
    { n: 512, median: null }
  ],
  fact: {
    looks: 'O(n)',
    confidence: 'medium confidence',
    reference: 'O(n)',
    ratio: '1.1× the same-language baseline',
    matches: true
  }
};

// Requirements 19.1 to 19.7 (workspace-v3 T46).
describe('EfficiencyTab', () => {
  it('shows the state sentence and a table as the text alternative', () => {
    const view = render(EfficiencyTab, { props: { model: measured } });
    expect(view.getByText('Measured on Submit.')).toBeTruthy();
    expect(view.getByRole('table')).toBeTruthy();
    expect(view.getByText('1.2 µs')).toBeTruthy();
    expect(view.getByText('pending')).toBeTruthy();
  });

  it('shows the looks line with its confidence and the reference', () => {
    const view = render(EfficiencyTab, { props: { model: measured } });
    expect(view.container.textContent).toContain('O(n), medium confidence');
    expect(view.container.textContent).toContain('O(n)');
  });

  it('says "Matches reference complexity" for a top result and never says optimal', () => {
    const view = render(EfficiencyTab, { props: { model: measured } });
    expect(view.getByText('Matches reference complexity')).toBeTruthy();
    expect(view.container.textContent?.toLowerCase()).not.toContain('optimal');
  });

  it('shows no fact before a complexity event', () => {
    const view = render(EfficiencyTab, {
      props: {
        model: { kind: 'measuring', text: 'Measuring…', points: [], fact: null }
      }
    });
    expect(view.queryByText('Matches reference complexity')).toBeNull();
    expect(view.queryByRole('table')).toBeNull();
  });
});
