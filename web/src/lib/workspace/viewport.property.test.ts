// Feature: workspace-v3, Property 1: viewport classes are exclusive and monotone
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { viewportClass, type ViewportClass } from './viewport';

const ORDER: ViewportClass[] = ['mobile', 'tablet', 'standard', 'wide'];
const rank = (c: ViewportClass) => ORDER.indexOf(c);

describe('Property 1: viewportClass', () => {
  it('returns one known class, the right one for the width, and never narrows as width grows', () => {
    fc.assert(
      fc.property(fc.nat({ max: 5000 }), fc.nat({ max: 5000 }), (a, b) => {
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        const cLo = viewportClass(lo);
        const cHi = viewportClass(hi);
        expect(ORDER).toContain(cLo);
        expect(rank(cHi)).toBeGreaterThanOrEqual(rank(cLo));
        expect(cHi === 'wide').toBe(hi >= 1280);
        expect(cHi === 'standard').toBe(hi >= 1024 && hi < 1280);
        expect(cHi === 'tablet').toBe(hi >= 768 && hi < 1024);
        expect(cHi === 'mobile').toBe(hi < 768);
      }),
      { numRuns: 100 }
    );
  });
});
