import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { verdictIcon, type VerdictKind } from './verdict-icon';
import VerdictIcon from './VerdictIcon.svelte';

// Requirements 4.6 and 27.5: each state has its own shape and accessible name.
describe('verdictIcon', () => {
  const expected: Record<VerdictKind, { shape: string; name: string }> = {
    pass: { shape: 'check', name: 'Passed' },
    fail: { shape: 'cross', name: 'Failed' },
    running: { shape: 'dot-ring', name: 'Running' },
    queued: { shape: 'ring', name: 'Queued' },
    ghost: { shape: 'wraith', name: 'Ghost found' },
    stopped: { shape: 'square', name: 'Stopped' }
  };

  it.each(Object.keys(expected) as VerdictKind[])(
    'gives the documented shape and name for %s',
    (kind) => {
      expect(verdictIcon(kind)).toEqual(expected[kind]);
    }
  );

  it('gives every state a different shape', () => {
    const shapes = (Object.keys(expected) as VerdictKind[]).map(
      (k) => verdictIcon(k).shape
    );
    expect(new Set(shapes).size).toBe(shapes.length);
  });
});

describe('VerdictIcon component', () => {
  it('hides the icon from assistive technology when the label is visible text', () => {
    const { container } = render(VerdictIcon, {
      props: { kind: 'pass', labelVisible: true }
    });
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
  });

  it('names the icon when no visible label is shown', () => {
    const { container } = render(VerdictIcon, {
      props: { kind: 'fail', labelVisible: false }
    });
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toBe('Failed');
  });
});
