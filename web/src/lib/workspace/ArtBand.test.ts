import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import ArtBand from './ArtBand.svelte';

// Requirements 9.1 to 9.6, 26.3, 26.4 (workspace-v3 T39).
describe('ArtBand', () => {
  it('locks the hint control with its description until a finished run exists', () => {
    const view = render(ArtBand, {
      props: { hintsUnlocked: false, onRevealHint: vi.fn() }
    });
    const button = view.getByRole('button', {
      name: 'Reveal a hint'
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(view.getByText('Run or submit once to unlock hints')).toBeTruthy();
  });

  it('calls onRevealHint when unlocked', async () => {
    const onRevealHint = vi.fn();
    const view = render(ArtBand, {
      props: { hintsUnlocked: true, onRevealHint }
    });
    await fireEvent.click(view.getByRole('button', { name: 'Reveal a hint' }));
    expect(onRevealHint).toHaveBeenCalledTimes(1);
  });

  it('renders the neutral pumpkin as a decorative, lazy image', () => {
    const view = render(ArtBand, {
      props: { hintsUnlocked: false, onRevealHint: vi.fn() }
    });
    const img = view.container.querySelector('img.pumpkin') as HTMLImageElement;
    expect(img).not.toBeNull();
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('aria-hidden')).toBe('true');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('width')).toBe('96');
    expect(img.getAttribute('height')).toBe('96');
  });

  it('keeps the reveal control usable when the pumpkin image fails', async () => {
    const onRevealHint = vi.fn();
    const view = render(ArtBand, {
      props: { hintsUnlocked: true, onRevealHint }
    });
    const img = view.container.querySelector('img.pumpkin') as HTMLImageElement;
    await fireEvent.error(img);
    const button = view.getByRole('button', {
      name: 'Reveal a hint'
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    await fireEvent.click(button);
    expect(onRevealHint).toHaveBeenCalledTimes(1);
  });
});
