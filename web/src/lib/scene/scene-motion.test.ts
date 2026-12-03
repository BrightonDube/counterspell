// dashboard-grimoire-v3 T20: scene keyframes and motion budget (Requirements 6.1, 6.2, 6.9, 5.1). The stylesheet is
// checked as text. Every keyframe block and every rule sits on one line in scene-motion.css, so the parser below can
// read it without a CSS engine.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(
  join(process.cwd(), 'src/lib/scene/scene-motion.css'),
  'utf8'
);

interface Rule {
  selector: string;
  body: string;
}

const keyframeLines = css
  .split('\n')
  .filter((line) => line.startsWith('@keyframes'));
const rules: Rule[] = css
  .split('\n')
  .filter((line) => line.includes('{') && !line.startsWith('@'))
  .map((line) => {
    const match = /^(.+?)\s*\{(.*)\}\s*$/.exec(line.trim());
    if (!match) throw new Error(`unparsed rule: ${line}`);
    return { selector: match[1].trim(), body: match[2] };
  });

/** Returns the body of the first rule for an exact selector. */
function bodyOf(selector: string): string {
  const rule = rules.find((r) => r.selector === selector);
  if (!rule) throw new Error(`no rule for ${selector}`);
  return rule.body;
}

/** The reduced-motion block: every line from the media query to the end of the file. */
const reducedBlock = css.slice(
  css.indexOf('@media (prefers-reduced-motion: reduce)')
);

/** Returns the body of the rule for an exact selector inside the reduced-motion block. */
function reducedBodyOf(selector: string): string {
  const line = reducedBlock
    .split('\n')
    .find((l) => l.trim().startsWith(`${selector} {`));
  if (!line) throw new Error(`no reduced-motion rule for ${selector}`);
  return /\{(.*)\}/.exec(line)?.[1].trim() ?? '';
}

/** Returns the property names declared in a body, without their values. */
const propertiesIn = (body: string) =>
  body
    .split(';')
    .map((declaration) => declaration.split(':')[0].trim())
    .filter((name) => name.length > 0 && !name.startsWith('--'));

describe('scene-motion.css', () => {
  it('scopes every rule under .scene', () => {
    for (const rule of rules) {
      expect(rule.selector.startsWith('.scene'), rule.selector).toBe(true);
    }
  });

  it('animates only transform, opacity and visibility, plus the moon filter', () => {
    for (const line of keyframeLines) {
      const name = /^@keyframes ([\w-]+)/.exec(line)?.[1] ?? '';
      const body = line.slice(line.indexOf('{') + 1, line.lastIndexOf('}'));
      const properties = [...body.matchAll(/([a-z-]+)\s*:/g)].map(
        (match) => match[1]
      );
      for (const property of properties) {
        const allowed =
          ['transform', 'opacity', 'visibility'].includes(property) ||
          (property === 'filter' && name === 'moon-lift');
        expect(allowed, `${name} animates ${property}`).toBe(true);
      }
    }
  });

  it('defines the keyframes that the scene uses', () => {
    const names = keyframeLines.map(
      (line) => /^@keyframes ([\w-]+)/.exec(line)?.[1]
    );
    expect(names).toEqual(
      expect.arrayContaining([
        'moon-glow',
        'moon-lift',
        'fog-drift',
        'sway-l',
        'sway-r',
        'smoke-sway',
        'smoke-rise'
      ])
    );
  });

  it('gives the fog layers durations of at least 12 seconds', () => {
    expect(bodyOf('.scene .fog-far')).toContain('fog-drift 18s');
    expect(bodyOf('.scene .fog-mid')).toContain('fog-drift 14s');
    expect(bodyOf('.scene .fog-near')).toContain('fog-drift 12s');
  });

  it('gives the trees 12 seconds and the smoke 9 and 18 seconds', () => {
    expect(bodyOf('.scene .tree-left')).toContain('sway-l 12s');
    expect(bodyOf('.scene .tree-right')).toContain('sway-r 12s');
    expect(bodyOf('.scene .smoke-main')).toContain('smoke-sway 9s');
    expect(bodyOf('.scene .smoke-ghost')).toContain('smoke-rise 18s');
  });

  it('keeps the moon on its 9 second cycle', () => {
    expect(bodyOf('.scene .moon-glow')).toContain('moon-glow 9s');
    expect(bodyOf('.scene .moon')).toContain('moon-lift 9s');
  });

  it('sets will-change only on the animated fog, tree and smoke layers', () => {
    const withHint = rules
      .filter((rule) => propertiesIn(rule.body).includes('will-change'))
      .map((rule) => rule.selector);
    expect(withHint.sort()).toEqual(
      [
        '.scene .fog-far',
        '.scene .fog-mid',
        '.scene .fog-near',
        '.scene .tree-left',
        '.scene .tree-right',
        '.scene .smoke-main',
        '.scene .smoke-ghost'
      ].sort()
    );
  });

  // dashboard-grimoire-v3 T22: pause when the stage is off screen or the tab is hidden, and a still composition under
  // reduced motion (Requirements 7.2, 7.4, 7.5, 7.6).
  it('pauses every scene animation when data-motion is off', () => {
    expect(bodyOf('.scene[data-motion="off"] *')).toContain(
      'animation-play-state: paused'
    );
  });

  it('starts the reduced-motion block with the prefers-reduced-motion query', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce) {');
  });

  it('stops every animation and transition under reduced motion', () => {
    expect(
      reducedBodyOf('.scene *, .scene *::before, .scene *::after')
    ).toContain('animation: none !important');
  });

  it('holds the moon glow at mid-pulse opacity 0.55 under reduced motion', () => {
    expect(reducedBodyOf('.scene .moon-glow')).toContain('opacity: 0.55');
  });

  it('stops the fog, trees and smoke from moving under reduced motion', () => {
    for (const selector of [
      '.scene .fog-far, .scene .fog-mid, .scene .fog-near',
      '.scene .tree-left, .scene .tree-right, .scene .smoke-main'
    ]) {
      expect(reducedBodyOf(selector), selector).toContain('transform: none');
    }
  });

  it('hides the smoke ghost and distant bats under reduced motion', () => {
    expect(reducedBodyOf('.scene .smoke-ghost, .scene .bat-distant')).toContain(
      'display: none'
    );
  });

  it('keeps only the mid-wing frame of the near bat under reduced motion', () => {
    expect(
      reducedBodyOf(
        '.scene .bat-near .f1, .scene .bat-near .f3, .scene .bat-near .f4'
      )
    ).toContain('display: none');
    expect(reducedBodyOf('.scene .bat-near .f2')).toContain(
      'visibility: visible'
    );
  });

  it('parks near bat a at 60 percent of the stage width under reduced motion', () => {
    expect(reducedBodyOf('.scene .bat-near[data-bat="a"]')).toContain(
      'transform: translateX(60cqw)'
    );
  });
});
