// Checks the workspace costume CSS in app.css (WP06). The ember is atmosphere:
// it must animate only compositor properties, never intercept input, and fall
// under the global reduced-motion collapse.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(resolve(here, '../../app.css'), 'utf8');
const shell = readFileSync(resolve(here, './WorkspaceShell.svelte'), 'utf8');

describe('workspace costume CSS (WP06)', () => {
  it('keeps ember-drift on the compositor (transform/opacity only)', () => {
    const keyframes = css.match(/@keyframes ember-drift\s*\{([\s\S]*?)\n\}/);
    expect(keyframes, 'ember-drift keyframes').not.toBeNull();
    const props = [
      ...(keyframes?.[1].matchAll(/^\s+([a-z-]+)\s*:/gm) ?? [])
    ].map((m) => m[1]);
    expect(new Set(props)).toEqual(new Set(['transform', 'opacity']));
  });

  it('renders the ember as a non-interactive animated hairline', () => {
    const rule = css.match(/\.workspace-ember\s*\{([^}]*)\}/);
    expect(rule, '.workspace-ember rule').not.toBeNull();
    expect(rule?.[1]).toMatch(/pointer-events:\s*none/);
    expect(rule?.[1]).toMatch(/animation:\s*ember-drift/);
  });

  it('falls under the global reduced-motion collapse', () => {
    const reduced = css.match(
      /@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\s*\}/
    );
    expect(reduced, 'global reduced-motion block').not.toBeNull();
    // The collapse targets every element, so the ember needs no own override.
    expect(reduced?.[1]).toMatch(/\*\s*,/);
    expect(reduced?.[1]).toMatch(/animation-duration:\s*0\.01ms\s*!important/);
  });
});

// test-change: T55. One shell markup tree now uses CSS breakpoints, so these checks read the shell's CSS and
// the DOM order of its columns instead of the retired per-mode markup and Tailwind grid class.
function columnsAt(query: string): string | null {
  const block = shell.match(
    // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp -- test-only pattern built from fixed strings in this file
    new RegExp(`${query}\\s*\\{[\\s\\S]*?grid-template-columns:\\s*([^;]+);`)
  );
  return block ? block[1].replace(/\s+/g, ' ').trim() : null;
}

describe('workspace shell grid (T35)', () => {
  it('uses the wide three-column grid: 420 px pane, editor, 300 px rail', () => {
    expect(columnsAt('@media \\(min-width: 1280px\\)')).toBe(
      '420px minmax(0, 1fr) 300px'
    );
  });

  it('keeps the Familiar rail as its own column, not inside the results', () => {
    const editorSnippet = shell.slice(
      shell.indexOf('{#snippet editorColumn()}'),
      shell.indexOf('{/snippet}', shell.indexOf('{#snippet editorColumn()}'))
    );
    expect(editorSnippet).not.toMatch(/railColumn\(\)/);
    const markup = shell.slice(shell.indexOf('<div class="workspace-shell"'));
    const editor = markup.indexOf('{@render editorColumn()}');
    const rail = markup.indexOf('{@render railColumn()}');
    expect(editor).toBeGreaterThan(-1);
    expect(rail).toBeGreaterThan(-1);
    expect(editor).toBeLessThan(rail);
  });

  it('stacks the rail under the editor below 1024 px', () => {
    expect(columnsAt('\\.workspace-shell')).toBe('minmax(0, 1fr)');
    const markup = shell.slice(shell.indexOf('<div class="workspace-shell"'));
    expect(markup.indexOf('class="shell-editor')).toBeLessThan(
      markup.indexOf('class="shell-rail')
    );
  });
});
