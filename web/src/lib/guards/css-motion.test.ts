// dashboard-grimoire-v3 T68: CSS motion guard (requirements 6.1, 6.2, 6.3, 6.5, 6.6, 6.9, 22.3). Every CSS file under
// the dashboard, the Grimoire and the scene is read as text. Durations and amounts come from ANIMATION-NOTES and the
// motion budget in the brief.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = process.cwd();
const CSS_DIRS = ['src/lib/dashboard', 'src/lib/grimoire', 'src/lib/scene'];
// workspace-v3 T58: the problem workspace keeps its keyframes in Svelte style blocks, so those files are read too.
const SVELTE_STYLE_DIRS = [
  'src/lib/workspace',
  'src/lib/familiar',
  'src/lib/motion',
  'src/lib/editor'
];
const ALLOWED_ANIMATED = new Set([
  'transform',
  'opacity',
  'visibility',
  'filter'
]);

function cssFiles(): string[] {
  const css = CSS_DIRS.flatMap((dir) => {
    const full = join(WEB_ROOT, dir);
    return readdirSync(full, { recursive: true })
      .map((entry) => join(full, String(entry)))
      .filter((path) => statSync(path).isFile() && path.endsWith('.css'));
  });
  const svelte = SVELTE_STYLE_DIRS.flatMap((dir) => {
    const full = join(WEB_ROOT, dir);
    return readdirSync(full, { recursive: true })
      .map((entry) => join(full, String(entry)))
      .filter((path) => statSync(path).isFile() && path.endsWith('.svelte'));
  });
  return [...css, ...svelte];
}

const sources = cssFiles().map((path) => ({
  name: relative(WEB_ROOT, path).split(sep).join('/'),
  text: readFileSync(path, 'utf8')
}));
const allCss = sources.map((source) => source.text).join('\n');

/** Returns the body text of every @keyframes block, by matching braces. */
function keyframeBodies(text: string): string[] {
  const bodies: string[] = [];
  let index = text.indexOf('@keyframes');
  while (index >= 0) {
    const open = text.indexOf('{', index);
    let depth = 0;
    for (let i = open; i < text.length; i += 1) {
      if (text[i] === '{') depth += 1;
      if (text[i] === '}') {
        depth -= 1;
        if (depth === 0) {
          bodies.push(text.slice(open + 1, i));
          break;
        }
      }
    }
    index = text.indexOf('@keyframes', open);
  }
  return bodies;
}

/** Returns the declared property names inside a keyframe body. */
function declaredProperties(body: string): string[] {
  return [...body.matchAll(/(?:^|[{;\s])([a-z-]+)\s*:/g)].map(
    (match) => match[1]
  );
}

describe('CSS motion guard (T68)', () => {
  it('animates only transform, opacity, visibility and filter in keyframes', () => {
    const offenders = sources.flatMap((source) =>
      keyframeBodies(source.text)
        .flatMap(declaredProperties)
        .filter((property) => !ALLOWED_ANIMATED.has(property))
        .map((property) => `${source.name}: ${property}`)
    );
    expect(offenders).toEqual([]);
  });

  it('keeps the fog layers at 12 s or longer', () => {
    const fog = [
      ...allCss.matchAll(
        /\.scene \.fog-\w+ \{[^}]*animation: fog-drift (\d+)s/g
      )
    ].map((m) => Number(m[1]));
    expect(fog).toHaveLength(3);
    for (const seconds of fog) expect(seconds).toBeGreaterThanOrEqual(12);
  });

  it('floats the wraith on an 8 s loop with a 6 to 10 px travel', () => {
    const wraith = sources.find((source) =>
      source.name.endsWith('scene/wraith.css')
    );
    expect(wraith?.text).toMatch(
      /\.wraith \{\s*animation: wraith-float 8s ease-in-out infinite/
    );
    const amount = /translateY\(-(\d+)px\)/.exec(wraith?.text ?? '');
    expect(amount).not.toBeNull();
    const px = Number(amount?.[1]);
    expect(px).toBeGreaterThanOrEqual(6);
    expect(px).toBeLessThanOrEqual(10);
  });

  it('sways the lantern on a 6 s loop by at most 2 degrees', () => {
    const props = sources.find((source) =>
      source.name.endsWith('scene/props.css')
    );
    expect(props?.text).toMatch(
      /animation: lantern-sway 6s ease-in-out infinite/
    );
    const degrees = [
      ...(props?.text ?? '').matchAll(/rotate\((-?[\d.]+)deg\)/g)
    ].map((m) => Math.abs(Number(m[1])));
    expect(degrees.length).toBeGreaterThan(0);
    for (const value of degrees) expect(value).toBeLessThanOrEqual(2);
  });

  it('pulses the candle glow on a 4 s loop', () => {
    const props = sources.find((source) =>
      source.name.endsWith('scene/props.css')
    );
    expect(props?.text).toMatch(
      /animation: candle-glow 4s ease-in-out infinite/
    );
  });

  it('bobs the workspace Familiar on a 5 s loop by at most 4 px', () => {
    const bob = sources.find((source) =>
      source.name.endsWith('familiar/RailFamiliar.svelte')
    );
    expect(bob?.text).toMatch(
      /animation: familiar-bob 5s ease-in-out infinite/
    );
    // test-change: FAM-4 (the guard read the first translateY in the file, which is the one-off react-laugh bounce, not the idle bob)
    const bobStart = bob?.text.indexOf('@keyframes familiar-bob') ?? -1;
    const bobBody =
      bobStart >= 0
        ? (keyframeBodies((bob?.text ?? '').slice(bobStart))[0] ?? '')
        : '';
    const amounts = [...bobBody.matchAll(/translateY\(-(\d+)px\)/g)].map((m) =>
      Number(m[1])
    );
    expect(amounts.length).toBeGreaterThan(0);
    for (const px of amounts) expect(px).toBeLessThanOrEqual(4);
  });

  it('sets will-change only on selectors that animate', () => {
    const offenders: string[] = [];
    for (const source of sources) {
      // Innermost blocks only: a selector followed by a body with no nested braces.
      for (const match of source.text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const [, selector, body] = match;
        if (/will-change/.test(body) && !/animation/.test(body)) {
          offenders.push(`${source.name}: ${selector.trim()}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
