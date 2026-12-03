// dashboard-grimoire-v3 T67: source guard for the dashboard, the Grimoire and the scene (requirements 1.5, 2.1, 3.1,
// 5.9, 22.2, 22.3). The scan reads source text only. Test files are excluded, so the mockup strings can appear in them.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = process.cwd();
const SCAN_DIRS = [
  'src/lib/dashboard',
  'src/lib/grimoire',
  'src/lib/scene',
  'src/lib/catalogue'
];
const SCAN_FILES = [
  'src/lib/familiar/dashboard-familiar.ts',
  'src/routes/dashboard/+page.svelte',
  'src/routes/problems/+page.svelte'
];
const SOURCE_EXT = /\.(svelte|ts|js|css)$/;

/** Lists source files under a directory, skipping test files. */
function sourceFiles(dir: string): string[] {
  const full = join(WEB_ROOT, dir);
  return readdirSync(full, { recursive: true })
    .map((entry) => join(full, String(entry)))
    .filter(
      (path) =>
        statSync(path).isFile() &&
        SOURCE_EXT.test(path) &&
        !/\.test\.(ts|js)$/.test(path)
    );
}

const files: string[] = [
  ...SCAN_DIRS.flatMap(sourceFiles),
  ...SCAN_FILES.map((file) => join(WEB_ROOT, file))
];

/** Returns "relative/path:line: snippet" for every line that matches. */
function findings(
  pattern: RegExp,
  skip: (path: string) => boolean = () => false,
  allow?: RegExp
): string[] {
  const hits: string[] = [];
  for (const path of files) {
    if (skip(path)) continue;
    const lines = readFileSync(path, 'utf8').split('\n');
    lines.forEach((line, index) => {
      // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp -- test-only pattern built from fixed strings in this file
      const matches = line.match(new RegExp(pattern.source, 'g')) ?? [];
      for (const match of matches) {
        if (allow && allow.test(match)) continue;
        hits.push(
          `${relative(WEB_ROOT, path).split(sep).join('/')}:${index + 1}: ${line.trim()}`
        );
      }
    });
  }
  return hits;
}

describe('page source guard (T67)', () => {
  it('uses no raw hex colours except the two approved scene values', () => {
    const hits = findings(/#[0-9a-fA-F]{3,8}\b/, () => false, /^#0d1214$/i);
    expect(hits).toEqual([]);
  });

  it('uses rgb(190 208 245) only as the moon glow colour', () => {
    const hits = findings(/rgb\(\s*190[ ,]+208[ ,]+245\s*\)/).filter(
      (hit) => !hit.includes('moon')
    );
    expect(hits).toEqual([]);
  });

  it('contains no video element and no webm or mp4 file', () => {
    expect(findings(/<video\b/)).toEqual([]);
    expect(findings(/\.(webm|mp4)\b/)).toEqual([]);
  });

  it('imports GSAP only inside the Familiar', () => {
    const hits = findings(
      /from\s+['"]gsap/,
      (path) => !path.includes(`${sep}familiar${sep}`)
    );
    expect(hits).toEqual([]);
  });

  it('uses the wordmark font only in the header and the shell', () => {
    const hits = findings(
      /font-wordmark/,
      (path) => !/header|shell/i.test(path)
    );
    expect(hits).toEqual([]);
  });

  it('contains none of the mockup strings outside test files', () => {
    const mockups = ['18 / 200', 'The Calm Gaps', '6 days', '41 nights'];
    for (const text of mockups) {
      const escaped = text.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
      // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp -- test-only pattern built from fixed strings in this file
      expect(findings(new RegExp(escaped, 'i'))).toEqual([]);
    }
  });
});
