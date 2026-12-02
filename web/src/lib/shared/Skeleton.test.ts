// dashboard-grimoire-v3 T25: the skeleton placeholder (Requirements 14.1, 14.7, 18.1, 6.8). Each test names the
// break it catches. `matchMedia` is a fake, so no test depends on the browser's motion setting.
import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Skeleton from './Skeleton.svelte';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Stubs the reduced-motion query. `reduce` is true when the visitor asked for reduced motion. */
function stubReducedMotion(reduce: boolean) {
  const query = {
    matches: reduce,
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  vi.stubGlobal('matchMedia', () => query);
  vi.stubGlobal('IntersectionObserver', undefined);
}

describe('Skeleton', () => {
  // Breaks if the placeholder collapses and the layout jumps when the real content arrives.
  it('reserves its box with the height it is given', () => {
    stubReducedMotion(false);
    const { container } = render(Skeleton, { props: { height: '120px' } });
    const box = container.querySelector('div');
    expect(box?.style.height).toBe('120px');
  });

  // Breaks if a box sized by aspect ratio loses its shape, for example a cover image placeholder.
  it('keeps an aspect ratio when a height is not given', () => {
    stubReducedMotion(false);
    const { container } = render(Skeleton, {
      props: { aspectRatio: '16 / 9' }
    });
    const box = container.querySelector('div');
    expect(box?.style.aspectRatio).toBe('16 / 9');
  });

  // Breaks if screen readers announce empty boxes as content.
  it('is hidden from assistive technology', () => {
    stubReducedMotion(false);
    const { container } = render(Skeleton, { props: { height: '1rem' } });
    expect(container.querySelector('div')?.getAttribute('aria-hidden')).toBe(
      'true'
    );
  });

  // Breaks if the shimmer runs for a visitor who asked for reduced motion (requirement 14.7).
  it('has no shimmer when reduced motion is on', () => {
    stubReducedMotion(true);
    const { container } = render(Skeleton, { props: { height: '1rem' } });
    expect(container.querySelector('div')?.classList.contains('skeleton')).toBe(
      false
    );
  });

  // Breaks if the shimmer is missing for a visitor who allows motion, so loading looks frozen.
  it('reuses the shared shimmer class when motion is allowed', () => {
    stubReducedMotion(false);
    const { container } = render(Skeleton, { props: { height: '1rem' } });
    expect(container.querySelector('div')?.classList.contains('skeleton')).toBe(
      true
    );
  });
});
