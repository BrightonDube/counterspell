import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { frameAt } from './carry-frame.js';
import { planCarry } from './carry-plan.js';
import { defined } from './test-arbitraries.js';
import SentinelHands from './SentinelHands.svelte';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/** @type {import('./types.js').Move} */
const E7E5 = {
  from: 'e7',
  to: 'e5',
  color: 'b',
  flags: 'b',
  piece: 'p',
  san: 'e5',
  lan: 'e7e5'
};
const HANDS = /** @type {const} */ (['left', 'right']);
const svgSource = readFileSync(resolve(here, './SentinelHands.svelte'), 'utf8');

afterEach(cleanup);

/** A 400 px board with 50 px squares, measured from the top-left of the container. */
const GEOMETRY = {
  rect: { left: 0, top: 0, width: 400, height: 400 },
  sq: 50,
  rail: 17.5
};

/**
 * Art whose file names carry the pose, so a test can see which pose was drawn.
 */
function makeArt() {
  /**
   * @param {string} hand
   * @param {string} pose
   */
  const entry = (hand, pose) => ({
    src: `/${pose}-${hand}.png`,
    width: 100,
    height: 200,
    anchor: { x: 50, y: 10 }
  });
  const poses = ['grip', 'reach', 'pinch', 'release'];
  return {
    left: Object.fromEntries(poses.map((p) => [p, entry('left', p)])),
    right: Object.fromEntries(poses.map((p) => [p, entry('right', p)]))
  };
}

/**
 * The hand images in the rendered root.
 * @param {HTMLElement} container
 */
function handImages(container) {
  return [...container.querySelectorAll('.sentinel-hands img')].filter(
    isHtmlElement
  );
}

/**
 * Type guard: keeps only HTML elements, which all rendered hand images are.
 * @param {Element} el
 * @returns {el is HTMLElement}
 */
function isHtmlElement(el) {
  return el instanceof HTMLElement;
}

/**
 * The top offset in pixels of a hand image, read from its inline style.
 * @param {HTMLElement} img
 */
function topOf(img) {
  return Number.parseFloat(img.style.top);
}

describe('SentinelHands accessibility', () => {
  it('is hidden from assistive technology and has no pointer events', () => {
    const { container } = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: makeArt() }
    });
    const root = container.querySelector('.sentinel-hands');
    expect(root?.getAttribute('aria-hidden')).toBe('true');
    expect(root?.getAttribute('style')).toContain('pointer-events: none');
    expect(getComputedStyle(defined(root)).pointerEvents).toBe('none');
  });

  it('has no focusable element', () => {
    const { container } = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: makeArt() }
    });
    expect(
      container.querySelectorAll('a, button, input, [tabindex]')
    ).toHaveLength(0);
  });

  it('gives each hand empty alt text and blocks dragging', () => {
    const { container } = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: makeArt() }
    });
    for (const img of handImages(container)) {
      expect(img.getAttribute('alt')).toBe('');
      expect(img.getAttribute('draggable')).toBe('false');
      expect(img.getAttribute('width')).toBe('100');
      expect(img.getAttribute('height')).toBe('200');
    }
  });
});

describe('SentinelHands rest poses', () => {
  it('draws both hands in the grip pose when there is no frame', () => {
    const { container } = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: makeArt() }
    });
    const srcs = handImages(container).map((img) => img.getAttribute('src'));
    expect(srcs).toEqual(['/grip-left.png', '/grip-right.png']);
  });

  it('renders nothing without geometry', () => {
    const { container } = render(SentinelHands, {
      props: { geometry: null, art: makeArt() }
    });
    expect(container.querySelector('.sentinel-hands')).toBeNull();
  });

  it('renders nothing without art', () => {
    const { container } = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: null }
    });
    expect(container.querySelector('.sentinel-hands')).toBeNull();
  });

  it('hides a hand whose image fails and reports it', async () => {
    const onhanderror = vi.fn();
    const { container } = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: makeArt(), onhanderror }
    });
    const left = handImages(container).find(
      (img) => img.getAttribute('src') === '/grip-left.png'
    );
    await fireEvent.error(defined(left));
    expect(onhanderror).toHaveBeenCalledWith('left');
    expect(handImages(container).map((img) => img.getAttribute('src'))).toEqual(
      ['/grip-right.png']
    );
  });

  it('adds the flinch class to both hands for the check pose', () => {
    const { container } = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: makeArt(), pose: 'check' }
    });
    for (const img of handImages(container)) {
      expect(img.classList.contains('hand-flinch')).toBe(true);
    }
  });

  it('uses the release pose for the victorious pose', () => {
    const { container } = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: makeArt(), pose: 'victorious' }
    });
    const srcs = handImages(container).map((img) => img.getAttribute('src'));
    expect(srcs).toEqual(['/release-left.png', '/release-right.png']);
  });

  it('drops the grip 3 px for the defeated pose', () => {
    const idle = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: makeArt(), pose: 'idle' }
    });
    const defeated = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: makeArt(), pose: 'defeated' }
    });
    const idleTop = topOf(handImages(idle.container)[0]);
    const defeatedTop = topOf(handImages(defeated.container)[0]);
    expect(defeatedTop - idleTop).toBeCloseTo(3, 6);
  });
});

describe('SentinelHands carry drawing', () => {
  it('draws the airborne pawn with one use of its sprite during the carry', () => {
    const plan = planCarry(E7E5);
    const frame = frameAt(plan, 1500);
    const { container } = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: makeArt(), frame }
    });
    expect(container.querySelectorAll('svg use[href="#bp"]')).toHaveLength(1);
  });

  it('places each hand at its frame position, anchored by the art anchor', () => {
    const plan = planCarry(E7E5);
    const frame = frameAt(plan, 1500);
    const { container } = render(SentinelHands, {
      props: { geometry: GEOMETRY, art: makeArt(), frame }
    });
    const imgs = handImages(container);
    const hands = { left: imgs[0], right: imgs[1] };
    for (const hand of HANDS) {
      const pos = frame.hands[hand].pos;
      const width = frame.hands[hand].width * GEOMETRY.sq;
      const scale = width / 100;
      const expectedLeft =
        GEOMETRY.rect.left + pos.u * GEOMETRY.sq - 50 * scale;
      const expectedTop = GEOMETRY.rect.top + pos.v * GEOMETRY.sq - 10 * scale;
      expect(Number.parseFloat(hands[hand].style.left)).toBeCloseTo(
        expectedLeft,
        6
      );
      expect(Number.parseFloat(hands[hand].style.top)).toBeCloseTo(
        expectedTop,
        6
      );
    }
  });

  it('puts the destination hand on its hover point during a snap', () => {
    const { container } = render(SentinelHands, {
      props: {
        geometry: GEOMETRY,
        art: makeArt(),
        snap: { hand: 'right', square: 'e5' },
        orientation: 'white'
      }
    });
    const right = handImages(container)[1];
    // e5 is column 4, row 3: centre (4.5, 3.5). The hover point is 0.25 right and 0.05 up.
    // Release width is 1.0 square, so the scale is 50 / 100 = 0.5 and the anchor offset is 25 px.
    expect(Number.parseFloat(right.style.left)).toBeCloseTo(4.75 * 50 - 25, 6);
    expect(Number.parseFloat(right.style.top)).toBeCloseTo(3.45 * 50 - 5, 6);
  });
});

describe('SentinelHands idle twitch and reduced motion (source check)', () => {
  it('repeats the twitch no faster than every 3 seconds', () => {
    const match = svgSource.match(/animation:\s*hand-twitch\s+([\d.]+)s/);
    expect(match).not.toBeNull();
    expect(Number(match?.[1])).toBeGreaterThanOrEqual(3);
    expect(svgSource).toContain('rotate: 2deg');
  });

  it('stops every animation on .sentinel-hands under reduced motion', () => {
    const block = svgSource.slice(
      svgSource.indexOf('@media (prefers-reduced-motion: reduce)')
    );
    expect(block).toContain('.sentinel-hands *');
    expect(block).toContain('animation: none !important');
  });
});
