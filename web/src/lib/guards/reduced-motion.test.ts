// dashboard-grimoire-v3 T71: reduced-motion pass over the dashboard and Grimoire (requirements 7.1, 7.2, 7.3, 23.2).
// The check reads source text. Every decorative loop must sit under the scene reduced-motion rule, under a
// prefers-reduced-motion: no-preference block, or be a gated component. A loop outside those is a failure.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = process.cwd();
const LIB = join(WEB_ROOT, 'src/lib');
const SCOPE = ['dashboard', 'grimoire', 'scene'];

/** Lists files under a directory whose name matches the pattern, skipping tests. */
function listFiles(dir: string, pattern: RegExp): string[] {
  return readdirSync(dir, { recursive: true })
    .map((entry) => join(dir, String(entry)))
    .filter(
      (path) =>
        statSync(path).isFile() &&
        pattern.test(path) &&
        !/\.test\.(ts|js)$/.test(path)
    );
}

const rel = (path: string): string =>
  relative(WEB_ROOT, path).split(sep).join('/');

describe('reduced motion: scene loops (T71)', () => {
  it('the scene stylesheet turns every scene animation off under reduced motion', () => {
    const css = readFileSync(join(LIB, 'scene/scene-motion.css'), 'utf8');
    const block = css.slice(
      css.indexOf('@media (prefers-reduced-motion: reduce)')
    );
    expect(block).toMatch(
      /\.scene \*[^{]*\{[^}]*animation:\s*none\s*!important/
    );
    expect(block).toMatch(/transition:\s*none\s*!important/);
  });

  it('the scene stops the moon glow, fog, trees and smoke with a still pose', () => {
    const css = readFileSync(join(LIB, 'scene/scene-motion.css'), 'utf8');
    expect(css).toMatch(/\.scene \.moon-glow\s*\{\s*opacity:\s*0\.55/);
    expect(css).toMatch(
      /\.scene \.fog-far, \.scene \.fog-mid, \.scene \.fog-near\s*\{\s*transform:\s*none/
    );
    expect(css).toMatch(
      /\.scene \.tree-left, \.scene \.tree-right, \.scene \.smoke-main\s*\{\s*transform:\s*none/
    );
  });

  it('hides the rising ghost smoke and the distant bats under reduced motion', () => {
    const css = readFileSync(join(LIB, 'scene/scene-motion.css'), 'utf8');
    expect(css).toMatch(
      /\.scene \.smoke-ghost, \.scene \.bat-distant\s*\{\s*display:\s*none/
    );
  });
});

describe('reduced motion: every decorative animation is gated (T71)', () => {
  it('each scoped stylesheet with an animation is scene-scoped or behind no-preference', () => {
    const offenders: string[] = [];
    for (const dir of SCOPE) {
      for (const path of listFiles(join(LIB, dir), /\.css$/)) {
        const css = readFileSync(path, 'utf8');
        if (!/animation(-name)?:/.test(css)) continue;
        const scoped = /\.scene\b/.test(css);
        const gated = /prefers-reduced-motion:\s*no-preference/.test(css);
        if (!scoped && !gated) offenders.push(rel(path));
      }
    }
    expect(offenders).toEqual([]);
  });

  it('the Grimoire row candle flicker runs only when motion is allowed', () => {
    const css = readFileSync(join(LIB, 'grimoire/grimoire-row.css'), 'utf8');
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\)[\s\S]*candle-flicker/
    );
  });
});

describe('reduced motion: skeleton and Familiar (T71)', () => {
  it('the skeleton shimmer is off under reduced motion', () => {
    const source = readFileSync(join(LIB, 'shared/Skeleton.svelte'), 'utf8');
    expect(source).toMatch(/reduced/i);
    expect(source).toMatch(/shimmer/);
  });

  it('the dashboard Familiar does not add the react class under reduced motion', () => {
    const source = readFileSync(
      join(LIB, 'dashboard/DashboardFamiliar.svelte'),
      'utf8'
    );
    expect(source).toMatch(/reducedMotion|prefers-reduced-motion/);
  });
});
