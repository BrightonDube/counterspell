// dashboard-grimoire-v3 T18: the static scene stage. Layers render in z-order, every image is decorative and
// loads lazily except the sky, an image error hides only its own layer, and the wrapper carries the placeholder
// colour (Requirements 5.1, 5.2, 5.9, 4.4, 8.1 to 8.4).
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { tick } from 'svelte';
import SceneStage from './SceneStage.svelte';

afterEach(() => cleanup());

/** Base file names in the order the layers must paint, bottom to top. */
const ORDER = [
  '01-sky-1920.webp',
  '02-moon-1024.webp',
  '02-moon-1024.webp',
  '05a-fog-far-1920.webp',
  '05b-fog-mid-1920.webp',
  '03a-tree-left-960.webp',
  '03b-tree-right-917.webp',
  '04-graves-fence-1920.webp',
  '07-spirit-smoke-720.webp',
  '07-spirit-smoke-720.webp',
  '05c-fog-near-1920.webp'
];

const fileName = (src: string | null) => (src ?? '').split('/').pop();

describe('SceneStage static render', () => {
  it('loads every responsive image candidate from the scene asset directory', () => {
    const { container } = render(SceneStage);
    const images = [...container.querySelectorAll('img[srcset]')];
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) {
      for (const candidate of image.getAttribute('srcset')?.split(',') ?? []) {
        expect(candidate.trim()).toMatch(/^\/art\/scene\/\S+\.webp \d+w$/);
      }
    }
  });

  it('renders the eleven layers in z-order', () => {
    const { container } = render(SceneStage);
    // test-change: DSH-1. Bats are now wrappers inside the stage (T21), so the layer test reads only the direct layer images.
    const images = Array.from(container.querySelectorAll('.scene > img'));
    expect(images.map((img) => fileName(img.getAttribute('src')))).toEqual(
      ORDER
    );
  });

  it('marks every image as decorative and decodes it asynchronously', () => {
    const { container } = render(SceneStage);
    for (const img of container.querySelectorAll('img')) {
      expect(img.getAttribute('alt')).toBe('');
      expect(img.getAttribute('aria-hidden')).toBe('true');
      expect(img.getAttribute('decoding')).toBe('async');
    }
  });

  it('lazy-loads every layer except the sky', () => {
    const { container } = render(SceneStage);
    const images = Array.from(container.querySelectorAll('img'));
    const sky = images[0];
    expect(sky.getAttribute('loading')).not.toBe('lazy');
    for (const img of images.slice(1)) {
      expect(img.getAttribute('loading')).toBe('lazy');
    }
  });

  it('reserves each box with the intrinsic width and height of its base file', () => {
    const { container } = render(SceneStage);
    const images = Array.from(container.querySelectorAll('img'));
    const moon = images[1];
    const tree = images[5];
    expect(moon.getAttribute('width')).toBe('1024');
    expect(moon.getAttribute('height')).toBe('1007');
    expect(tree.getAttribute('width')).toBe('960');
    expect(tree.getAttribute('height')).toBe('1212');
  });

  it('positions each layer with the percentages from the notes', () => {
    const { container } = render(SceneStage);
    const fogFar = Array.from(container.querySelectorAll('img')).find((img) =>
      (img.getAttribute('src') ?? '').endsWith('05a-fog-far-1920.webp')
    );
    expect(fogFar?.style.left).toBe('-2.08%');
    expect(fogFar?.style.top).toBe('27.78%');
    expect(fogFar?.style.width).toBe('104.17%');
    expect(fogFar?.style.opacity).toBe('0.85');
  });

  it('renders no video element', () => {
    const { container } = render(SceneStage);
    expect(container.querySelector('video')).toBeNull();
  });

  it('paints the placeholder colour behind the layers', () => {
    const { container } = render(SceneStage);
    const root = container.querySelector<HTMLElement>('.scene');
    expect(root?.style.backgroundColor).toBe('#0d1214');
  });

  it('hides only the layer whose image fails to load', async () => {
    const { container } = render(SceneStage);
    const images = Array.from(container.querySelectorAll('img'));
    const failing = images[3];
    await fireEvent.error(failing);
    expect(failing.hidden).toBe(true);
    for (const [index, img] of images.entries()) {
      if (index !== 3) expect(img.hidden, `layer ${index}`).toBe(false);
    }
  });
});

// dashboard-grimoire-v3 T21: bats. By default the stage shows one near bat (a) and one distant bat (Requirements 6.4, 5.2).
describe('SceneStage bats', () => {
  it('renders one near bat and one distant bat by default', () => {
    const { container } = render(SceneStage);
    expect(container.querySelectorAll('.bat-near')).toHaveLength(1);
    expect(container.querySelector('.bat-near')?.getAttribute('data-bat')).toBe(
      'a'
    );
    expect(container.querySelectorAll('.bat-distant')).toHaveLength(1);
  });

  it('does not render near bats b or c by default', () => {
    const { container } = render(SceneStage);
    expect(container.querySelector('[data-bat="b"]')).toBeNull();
    expect(container.querySelector('[data-bat="c"]')).toBeNull();
  });

  it('crosses the near bat in 11 seconds and flaps every 0.6 seconds', () => {
    const { container } = render(SceneStage);
    const bat = container.querySelector<HTMLElement>(
      '.bat-near'
    ) as HTMLElement;
    expect(bat.style.getPropertyValue('--cross')).toBe('11s');
    expect(bat.style.getPropertyValue('--fp')).toBe('0.6s');
  });

  it('flaps the near bat through the frames 06a, 06b, 06c, 06b', () => {
    const { container } = render(SceneStage);
    const frames = ['f1', 'f2', 'f3', 'f4'].map((name) =>
      container.querySelector(`.bat-near .${name}`)
    );
    expect(
      frames.map((frame) => fileName(frame?.getAttribute('src') ?? null))
    ).toEqual([
      '06a-bat-wings-up.svg',
      '06b-bat-wings-mid.svg',
      '06c-bat-wings-down.svg',
      '06b-bat-wings-mid.svg'
    ]);
  });

  it('uses the static distant bat art', () => {
    const { container } = render(SceneStage);
    const distant = container.querySelector('.bat-distant img');
    expect(fileName(distant?.getAttribute('src') ?? null)).toBe(
      '06d-bat-distant.svg'
    );
  });

  it('renders the near bats it is asked for and no distant bats when none are requested', () => {
    const { container } = render(SceneStage, {
      props: { nearBats: ['a', 'b'], distantBats: 0 }
    });
    expect(container.querySelectorAll('.bat-near')).toHaveLength(2);
    expect(container.querySelectorAll('.bat-distant')).toHaveLength(0);
  });
});

// dashboard-grimoire-v3 T22: the stage reports whether its loops may run, so the CSS can pause them (Requirement 7.2).
describe('SceneStage motion state', () => {
  it('sets data-motion to on while the tab is visible', () => {
    const { container } = render(SceneStage);
    expect(container.querySelector('.scene')?.getAttribute('data-motion')).toBe(
      'on'
    );
  });

  it('sets data-motion to off when the tab is hidden, and back on when it is shown', async () => {
    const { container } = render(SceneStage);
    const stage = () => container.querySelector('.scene');
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => true
    });
    document.dispatchEvent(new Event('visibilitychange'));
    await tick();
    expect(stage()?.getAttribute('data-motion')).toBe('off');
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => false
    });
    document.dispatchEvent(new Event('visibilitychange'));
    await tick();
    expect(stage()?.getAttribute('data-motion')).toBe('on');
  });
});

// workspace-v3 T32: the foot variant, the still composition and the fog-only drift (Requirements 9.1, 9.5, 25.2, 26.3).
describe('SceneStage foot variant', () => {
  it('renders only the sky, graves and the two fog banks, in z-order', () => {
    const { container } = render(SceneStage, { props: { variant: 'foot' } });
    const names = Array.from(container.querySelectorAll('.scene > img')).map(
      (img) => fileName(img.getAttribute('src'))
    );
    expect(names).toEqual([
      '01-sky-1920.webp',
      '04-graves-fence-1920.webp',
      '05b-fog-mid-1920.webp',
      '05c-fog-near-1920.webp'
    ]);
  });

  it('draws no bats in the foot variant', () => {
    const { container } = render(SceneStage, { props: { variant: 'foot' } });
    expect(container.querySelectorAll('.bat').length).toBe(0);
  });

  it('marks the still composition so every animation is off', () => {
    const { container } = render(SceneStage, { props: { still: true } });
    expect(container.querySelector('.scene')?.getAttribute('data-still')).toBe(
      'true'
    );
    expect(container.querySelector('.scene')?.getAttribute('data-motion')).toBe(
      'off'
    );
  });

  it('marks fogDrift so only the two fog layers keep moving', () => {
    const { container } = render(SceneStage, { props: { fogDrift: true } });
    expect(
      container.querySelector('.scene')?.getAttribute('data-fog-only')
    ).toBe('true');
  });

  it('hides only the layer whose image failed', async () => {
    const { container } = render(SceneStage, { props: { variant: 'foot' } });
    const graves = container.querySelector(
      '.scene > img.graves'
    ) as HTMLImageElement;
    await fireEvent.error(graves);
    await tick();
    expect(graves.hidden).toBe(true);
    const sky = container.querySelector('.scene > img.sky') as HTMLImageElement;
    expect(sky.hidden).toBe(false);
  });
});

// workspace-v3 T33: the rail variant (Requirements 21.1, 21.2, 21.3, 21.5).
describe('SceneStage rail variant', () => {
  it('carries the rail variant and shifts the stage by anchorX', () => {
    const { container } = render(SceneStage, {
      props: { variant: 'rail', anchorX: 12 }
    });
    const crop = container.querySelector('.scene-crop') as HTMLElement;
    expect(crop.getAttribute('data-variant')).toBe('rail');
    expect(crop.style.left).toBe('-12%');
  });

  it('defaults the anchor to no shift', () => {
    const { container } = render(SceneStage, { props: { variant: 'rail' } });
    const crop = container.querySelector('.scene-crop') as HTMLElement;
    expect(crop.style.left).toBe('0%');
  });

  it('draws one near bat (a) and one distant bat by default', () => {
    const { container } = render(SceneStage, { props: { variant: 'rail' } });
    const near = Array.from(container.querySelectorAll('.bat-near')).map(
      (bat) => bat.getAttribute('data-bat')
    );
    expect(near).toEqual(['a']);
    expect(container.querySelectorAll('.bat-distant').length).toBe(1);
  });

  it('does not draw bats B or C by default', () => {
    const { container } = render(SceneStage, { props: { variant: 'rail' } });
    expect(container.querySelector('[data-bat="b"]')).toBeNull();
    expect(container.querySelector('[data-bat="c"]')).toBeNull();
  });
});
