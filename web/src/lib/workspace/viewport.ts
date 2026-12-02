// Viewport classes for the problem workspace. The breakpoints match requirement 6 and the
// design's responsive table. The function is pure so the layout can be tested without a window.

export const BREAKPOINTS = { standard: 1024, wide: 1280, tablet: 768 } as const;

export type ViewportClass = 'wide' | 'standard' | 'tablet' | 'mobile';

/** Returns exactly one class for a CSS pixel width. Larger widths never give a narrower class. */
export function viewportClass(width: number): ViewportClass {
  if (width >= BREAKPOINTS.wide) return 'wide';
  if (width >= BREAKPOINTS.standard) return 'standard';
  if (width >= BREAKPOINTS.tablet) return 'tablet';
  return 'mobile';
}
