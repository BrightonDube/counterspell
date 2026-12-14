// Feature: workspace-v3, Property 17: the complexity meter marks only measured and reference classes
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CLASS_ORDER, meterModel } from './complexity-meter';
import type { ComplexityFact } from './types';

const classArb = fc.constantFrom(...CLASS_ORDER);

describe('Property 17: the complexity meter marks only measured and reference classes', () => {
  it('is empty iff no fact, and each marker sits at its class index over the order', () => {
    fc.assert(
      fc.property(
        fc.option(
          fc.record<ComplexityFact>({
            measuredClass: classArb,
            confidence: fc.constantFrom('low', 'medium', 'high'),
            reference: classArb,
            ratioVsBaseline: fc.constant(null)
          }),
          { nil: undefined }
        ),
        (fact) => {
          const model = meterModel(fact);
          expect(model.kind === 'empty').toBe(fact === undefined);
          if (fact === undefined) return;
          const measuredIndex = (CLASS_ORDER as readonly string[]).indexOf(
            fact.measuredClass
          );
          const referenceIndex = (CLASS_ORDER as readonly string[]).indexOf(
            fact.reference
          );
          expect(model.measured?.index).toBe(measuredIndex);
          expect(model.measured?.position).toBeCloseTo(measuredIndex / 6);
          expect(model.reference?.index).toBe(referenceIndex);
          expect(model.measured?.hollow).toBe(fact.confidence === 'low');
        }
      ),
      { numRuns: 100 }
    );
  });
});
