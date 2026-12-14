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

// workspace-v3 T55: the shell has one markup tree and CSS breakpoints, and no longer reads the retired layout modules.
import shellSource from './WorkspaceShell.svelte?raw';
describe('workspace shell layout', () => {
  it('uses CSS breakpoints on one markup tree and the spec-1 motion helper', () => {
    expect(shellSource).toContain('@media (min-width: 1280px)');
    expect(shellSource).toContain(
      '@media (min-width: 1024px) and (max-width: 1279px)'
    );
    expect(shellSource).not.toContain('createLayoutMode');
    expect(shellSource).not.toContain('reduced-motion.svelte');
    expect(shellSource).toContain("from '../motion/motion.svelte'");
  });
});
