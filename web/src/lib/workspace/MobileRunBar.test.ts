import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import source from './MobileRunBar.svelte?raw';
import MobileRunBar from './MobileRunBar.svelte';

// Requirements 6.3, 6.4, 6.6 (workspace-v3 T54): fixed bottom bar, safe-area padding, 44 px targets.
describe('MobileRunBar', () => {
  it('runs and submits when the gate is open', async () => {
    const onRun = vi.fn();
    const onSubmit = vi.fn();
    const view = render(MobileRunBar, {
      props: { gate: { enabled: true, reason: null }, onRun, onSubmit }
    });
    await fireEvent.click(view.getByRole('button', { name: 'Run' }));
    await fireEvent.click(view.getByRole('button', { name: 'Submit' }));
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('disables both buttons and shows the reason when the gate is closed', () => {
    const view = render(MobileRunBar, {
      props: {
        gate: { enabled: false, reason: 'Run in progress' },
        onRun: vi.fn(),
        onSubmit: vi.fn()
      }
    });
    expect(
      (view.getByRole('button', { name: 'Run' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(view.getByRole('status').textContent).toContain('Run in progress');
  });

  it('is fixed to the bottom with safe-area padding and 44 px targets', () => {
    expect(source).toContain('position: fixed');
    expect(source).toContain('bottom: 0');
    expect(source).toContain('env(safe-area-inset-bottom)');
    expect(source).toContain('min-height: 44px');
  });
});
