// dashboard-grimoire-v3 T70: focus, keyboard and live-region audit over the dashboard and Grimoire markup
// (requirements 4.1, 4.2, 4.3, 4.5, 9.9). The audit reads source text only. Test files are excluded.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = process.cwd();
const SCAN_DIRS = ['src/lib/dashboard', 'src/lib/grimoire', 'src/lib/scene'];
const SCAN_FILES = [
  'src/routes/dashboard/+page.svelte',
  'src/routes/problems/+page.svelte'
];

/** Lists the Svelte source files under a directory, skipping tests. */
function sourceFiles(dir: string): string[] {
  const full = join(WEB_ROOT, dir);
  return readdirSync(full, { recursive: true })
    .map((entry) => join(full, String(entry)))
    .filter(
      (path) =>
        statSync(path).isFile() &&
        path.endsWith('.svelte') &&
        !/\.test\.(ts|js)$/.test(path)
    );
}

const FILES: string[] = [
  ...SCAN_DIRS.flatMap(sourceFiles),
  ...SCAN_FILES.map((file) => join(WEB_ROOT, file))
];

/** Relative, slash-separated path for readable failure messages. */
function rel(path: string): string {
  return relative(WEB_ROOT, path).split(sep).join('/');
}

/** Opening tags of the given element names, including multi-line attribute lists. */
function openingTags(
  source: string,
  names: string[]
): { name: string; attrs: string; line: number }[] {
  // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp -- test-only pattern built from fixed strings in this file
  const start = new RegExp(`<(${names.join('|')})\\b`, 'g');
  const tags: { name: string; attrs: string; line: number }[] = [];
  for (const match of source.matchAll(start)) {
    // Brace-aware scan: a '>' inside an expression such as onclick={() => f()} does not end the tag.
    let depth = 0;
    let quote: string | null = null;
    let end = match.index + match[0].length;
    for (; end < source.length; end += 1) {
      const char = source[end];
      if (quote) {
        if (char === quote) quote = null;
      } else if (depth === 0 && (char === '"' || char === "'")) {
        quote = char;
      } else if (char === '{') {
        depth += 1;
      } else if (char === '}') {
        depth -= 1;
      } else if (char === '>' && depth === 0) {
        break;
      }
    }
    tags.push({
      name: match[1],
      attrs: source.slice(match.index + match[0].length, end),
      line: source.slice(0, match.index).split('\n').length
    });
  }
  return tags;
}

describe('focus audit (T70)', () => {
  it('gives every link, button, select, input and textarea the focus-candle class', () => {
    const missing: string[] = [];
    for (const path of FILES) {
      const source = readFileSync(path, 'utf8');
      for (const tag of openingTags(source, [
        'button',
        'a',
        'select',
        'input',
        'textarea'
      ])) {
        if (!tag.attrs.includes('focus-candle')) {
          missing.push(`${rel(path)}:${tag.line} <${tag.name}>`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});

describe('live-region audit (T70)', () => {
  // The only live regions allowed on the two pages: the Latest_Result speech (Familiar bubble), the Grimoire
  // matching count, and load errors. Everything else, including scene animation frames, must stay silent.
  // test-change: DSH-1. The hero announces the outcome of Random unsolved (T32), a meaningful change, so it is allowed.
  const ALLOWED = [
    'src/lib/dashboard/DashboardFamiliar.svelte aria-live',
    'src/lib/dashboard/DashboardHero.svelte role=status',
    'src/lib/dashboard/DashboardScreen.svelte role=alert',
    'src/lib/grimoire/GrimoireList.svelte role=alert',
    'src/lib/grimoire/GrimoireToolbar.svelte role=status'
  ];

  it('exposes only the three permitted live regions and no scene animation', () => {
    const found: string[] = [];
    for (const path of FILES) {
      const source = readFileSync(path, 'utf8');
      for (const match of source.matchAll(
        /role="(status|alert)"|aria-live=/g
      )) {
        const marker = match[1] ? `role=${match[1]}` : 'aria-live';
        found.push(`${rel(path)} ${marker}`);
      }
    }
    expect(found.sort()).toEqual([...ALLOWED].sort());
  });
});

describe('icon name audit (T70)', () => {
  it('gives every informative svg an accessible name or hides it from assistive tech', () => {
    const unnamed: string[] = [];
    for (const path of FILES) {
      const source = readFileSync(path, 'utf8');
      for (const tag of openingTags(source, ['svg'])) {
        const named = /aria-label=|aria-labelledby=|role="img"/.test(tag.attrs);
        const hidden = /aria-hidden="true"/.test(tag.attrs);
        if (!named && !hidden) {
          unnamed.push(`${rel(path)}:${tag.line} <svg>`);
        }
      }
    }
    expect(unnamed).toEqual([]);
  });
});
