// dashboard-grimoire-v3 T19: crop, mask and container rules for the scene stage (Requirements 5.3, 5.5, 5.6, 5.7).
// The rules are checked as CSS text, because jsdom does not apply stylesheets or layout.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import SceneStage from './SceneStage.svelte';

afterEach(() => cleanup());

// Vitest returns CSS imports as an empty string, so the sheet is read from disk. Tests run from the web directory.
const sceneStageCss = readFileSync(
  join(process.cwd(), 'src/lib/scene/scene-stage.css'),
  'utf8'
);

/** Returns the declarations inside the first rule whose selector text matches exactly, with whitespace collapsed. */
function declarationsOf(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp -- selector is regex-escaped inline; test-only CSS read
  const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(css);
  if (!match) throw new Error(`no rule for ${selector}`);
  return match[1].replace(/\s+/g, ' ').trim();
}

describe('scene-stage.css', () => {
  it('clips the crop wrapper to its box', () => {
    expect(declarationsOf(sceneStageCss, '.scene-crop')).toContain(
      'overflow: hidden'
    );
  });

  it('makes the stage a 16:9 inline-size container so child percentages scale', () => {
    const stage = declarationsOf(sceneStageCss, '.scene');
    expect(stage).toContain('container-type: inline-size');
    expect(stage).toContain('aspect-ratio: 16/9');
  });

  // test-change: DSH-1. The mask stop is the keyword black, not #000, so the page source has no raw hex (page-source guard, T67).
  it('fades the hero art into the text with a left-to-right mask', () => {
    expect(
      declarationsOf(sceneStageCss, '.scene-crop[data-variant="hero"]')
    ).toContain('linear-gradient(to right, transparent 0, black 22%)');
  });

  it('fades the band art with the same left-to-right mask', () => {
    expect(
      declarationsOf(sceneStageCss, '.scene-crop[data-variant="band"]')
    ).toContain('linear-gradient(to right, transparent 0, black 22%)');
  });

  it('anchors the band stage 18 percent above its box so the moon and canopy show', () => {
    expect(
      declarationsOf(sceneStageCss, '.scene-crop[data-variant="band"] .scene')
    ).toContain('top: -18%');
  });

  it('anchors the hero stage to the top left corner', () => {
    const hero = declarationsOf(
      sceneStageCss,
      '.scene-crop[data-variant="hero"] .scene'
    );
    expect(hero).toContain('top: 0');
    expect(hero).toContain('left: 0');
  });

  it('switches the hero mask to top-to-bottom on narrow screens', () => {
    const mobile =
      /@media \(max-width: 767px\)\s*\{[\s\S]*?\.scene-crop\[data-variant="hero"\]\s*\{([^}]*)\}/.exec(
        sceneStageCss
      );
    expect(mobile, 'a mobile hero rule').not.toBeNull();
    expect(mobile?.[1]).toContain(
      'linear-gradient(to bottom, transparent 0, black 22%)'
    );
  });
});

describe('SceneStage variant', () => {
  it('wraps the stage in a crop element that carries the variant', () => {
    const { container } = render(SceneStage, { props: { variant: 'band' } });
    const crop = container.querySelector('.scene-crop');
    expect(crop?.getAttribute('data-variant')).toBe('band');
    expect(crop?.querySelector('.scene')).not.toBeNull();
  });

  it('defaults to the hero variant', () => {
    const { container } = render(SceneStage);
    expect(
      container.querySelector('.scene-crop')?.getAttribute('data-variant')
    ).toBe('hero');
  });
});
