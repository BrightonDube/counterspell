import { describe, expect, it } from 'vitest';
import { viewportClass } from './viewport';

describe('viewportClass', () => {
  it('switches at 768 px', () => {
    expect(viewportClass(767)).toBe('mobile');
    expect(viewportClass(768)).toBe('tablet');
  });
  it('switches at 1024 px', () => {
    expect(viewportClass(1023)).toBe('tablet');
    expect(viewportClass(1024)).toBe('standard');
  });
  it('switches at 1280 px', () => {
    expect(viewportClass(1279)).toBe('standard');
    expect(viewportClass(1280)).toBe('wide');
  });
});
