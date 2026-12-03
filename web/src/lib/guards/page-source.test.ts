// dashboard-grimoire-v3 T67, extended by workspace-v3 T58: source guard for the dashboard, the Grimoire, the scene and
// the problem workspace (requirements 1.5, 2.1, 3.1, 5.9, 22.2, 22.3; workspace 2.5, 3.1, 4.1, 22.10, 25.5, 25.6,
// 26.2, 30.4). The scan reads source text only. Test files are excluded, so the mockup strings can appear in them.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = process.cwd();
const SCAN_DIRS = [
  'src/lib/dashboard',
  'src/lib/grimoire',
  'src/lib/scene',
  'src/lib/catalogue',
  'src/lib/workspace',
  'src/lib/editor',
  'src/lib/familiar',
  'src/lib/motion',
  'src/routes/problems/[slug]'
];
const SCAN_FILES = [
  'src/lib/familiar/dashboard-familiar.ts',
  'src/routes/dashboard/+page.svelte',
  'src/routes/problems/+page.svelte'
];
const SOURCE_EXT = /\.(svelte|ts|js|css)$/;

// Files that the rules below do not apply to, each with its reason.
// - Monaco needs literal colours in its theme object. The palette values there are the Crypt theme from docs/palette.md.
// - AnimatedJacko is the legacy mascot used by the landing and the dashboard, not by the workspace. Retired later.
const HEX_ALLOWED_FILES = ['src/lib/editor/crypt-theme.ts'];
const LEGACY_MEDIA_FILES = ['src/lib/familiar/AnimatedJacko.svelte'];

/** Lists source files under a directory, skipping test files. */
function sourceFiles(dir: string): string[] {
  const full = join(WEB_ROOT, dir);
  return readdirSync(full, { recursive: true })
    .map((entry) => join(full, String(entry)))
    .filter(
      (path) =>
        statSync(path).isFile() &&
        SOURCE_EXT.test(path) &&
        !/\.test\.(ts|js)$/.test(path) &&
        !path.includes(`${sep}__fixtures__${sep}`)
    );
}

const files: string[] = [
  ...SCAN_DIRS.flatMap(sourceFiles),
  ...SCAN_FILES.map((file) => join(WEB_ROOT, file))
];

/** Repo-relative path with forward slashes. */
function rel(path: string): string {
  return relative(WEB_ROOT, path).split(sep).join('/');
}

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
        hits.push(`${rel(path)}:${index + 1}: ${line.trim()}`);
      }
    });
  }
  return hits;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}

describe('page source guard (T67, workspace T58)', () => {
  it('uses no raw hex colours except the two approved scene values and the Crypt theme file', () => {
    const hits = findings(
      /#[0-9a-fA-F]{3,8}\b/,
      (path) => HEX_ALLOWED_FILES.includes(rel(path)),
      /^#0d1214$/i
    );
    expect(hits).toEqual([]);
  });

  it('uses rgb(190 208 245) only as the moon glow colour', () => {
    const hits = findings(/rgb\(\s*190[ ,]+208[ ,]+245\s*\)/).filter(
      (hit) => !hit.includes('moon')
    );
    expect(hits).toEqual([]);
  });

  it('contains no video element and no webm or mp4 file', () => {
    const skip = (path: string) => LEGACY_MEDIA_FILES.includes(rel(path));
    expect(findings(/<video\b/, skip)).toEqual([]);
    expect(findings(/\.(webm|mp4)\b/, skip)).toEqual([]);
  });

  it('uses no {@html} anywhere in the scanned code', () => {
    expect(findings(/\{@html/)).toEqual([]);
  });

  it('imports GSAP only in the Familiar timelines module', () => {
    const hits = findings(
      /from\s+['"]gsap/,
      (path) => rel(path) === 'src/lib/familiar/mascot/timelines.ts'
    );
    expect(hits).toEqual([]);
  });

  it('imports no AnimatedJacko or AnimatedArt from the workspace, editor, motion or problem route', () => {
    const hits = findings(
      /import\s+\w+\s+from\s+['"][^'"]*(AnimatedJacko|AnimatedArt)\.svelte['"]/,
      (path) => {
        const name = rel(path);
        return !(
          name.startsWith('src/lib/workspace/') ||
          name.startsWith('src/lib/editor/') ||
          name.startsWith('src/lib/motion/') ||
          name.startsWith('src/routes/problems/')
        );
      }
    );
    expect(hits).toEqual([]);
  });

  it('imports no test fixtures in production code', () => {
    expect(findings(/__fixtures__/)).toEqual([]);
  });

  it('uses the wordmark font only in the header and the shell', () => {
    const hits = findings(
      /font-wordmark/,
      (path) => !/header|shell/i.test(path)
    );
    expect(hits).toEqual([]);
  });

  it('contains none of the mockup strings outside test files', () => {
    const mockups = [
      '18 / 200',
      'The Calm Gaps',
      '6 days',
      '41 nights',
      'calm_gaps',
      'Two passes in',
      '1.4 s',
      'Running tests (2 of 3)',
      'O(1) space',
      'optimal'
    ];
    for (const text of mockups) {
      // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp -- test-only pattern built from fixed strings in this file
      expect(findings(new RegExp(escapeRegExp(text), 'i'))).toEqual([]);
    }
  }, 15_000);
});
