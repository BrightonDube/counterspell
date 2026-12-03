import { describe, expect, it } from 'vitest';
import { CLASS_ORDER, meterModel, oNotation } from './complexity-meter';

describe('oNotation', () => {
  it('writes superscripts for powers', () => {
    expect(oNotation('n^2')).toBe('O(n²)');
    expect(oNotation('n^3')).toBe('O(n³)');
  });
  it('writes log n plainly', () => {
    expect(oNotation('log n')).toBe('O(log n)');
  });
  it('gives a placeholder for an unknown class', () => {
    expect(oNotation('n!')).toBe('O(?)');
  });
});

describe('meterModel', () => {
  it('is empty with "Not measured yet" when there is no fact', () => {
    const model = meterModel(undefined);
    expect(model.kind).toBe('empty');
    expect(model.caption).toBe('Not measured yet');
    expect(model.measured).toBeNull();
    expect(model.reference).toBeNull();
  });

  it('is empty for an unknown measured class', () => {
    const model = meterModel({
      measuredClass: 'n!',
      confidence: 'high',
      reference: 'n',
      ratioVsBaseline: null
    });
    expect(model.kind).toBe('empty');
    expect(model.caption).toBe('Not measured yet');
  });

  it('places the measured marker and the reference tick on the track', () => {
    const model = meterModel({
      measuredClass: 'n^2',
      confidence: 'medium',
      reference: 'n',
      ratioVsBaseline: null
    });
    expect(model.measured).toEqual({
      index: 4,
      position: 4 / 6,
      label: 'O(n²)',
      hollow: false
    });
    expect(model.reference).toEqual({
      index: 2,
      position: 2 / 6,
      label: 'O(n)'
    });
    expect(model.caption).toBe('Looks O(n²), reference O(n)');
  });

  it('hollows the marker and says so at low confidence', () => {
    const model = meterModel({
      measuredClass: 'n log n',
      confidence: 'low',
      reference: 'n',
      ratioVsBaseline: null
    });
    expect(model.measured?.hollow).toBe(true);
    expect(model.caption).toContain('(low confidence)');
  });

  it('keeps the same track order as the server class list', () => {
    expect(CLASS_ORDER).toEqual([
      '1',
      'log n',
      'n',
      'n log n',
      'n^2',
      'n^3',
      '2^n'
    ]);
  });
});
