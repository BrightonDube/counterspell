// @vitest-environment node
// Skull favicon and manifest icons (T02). The skull PNGs replace the moon SVG icon.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const webRoot = resolve(import.meta.dirname, '../../..');
const appHtml = readFileSync(resolve(webRoot, 'src/app.html'), 'utf8');
const manifest = JSON.parse(
  readFileSync(resolve(webRoot, 'static/manifest.webmanifest'), 'utf8')
) as {
  icons: { src: string; sizes: string; type: string; purpose?: string }[];
};

const SCENE = '/art/scene/';

// Returns every <link> tag in app.html as a string.
function linkTags(): string[] {
  return appHtml.match(/<link\b[^>]*>/g) ?? [];
}

function findLink(predicate: (tag: string) => boolean): string {
  const tag = linkTags().find(predicate);
  if (!tag) throw new Error('expected link tag not found in app.html');
  return tag;
}

describe('app head icons', () => {
  it.each([16, 32, 64])(
    'links the %i px skull as a rel=icon with matching sizes',
    (size) => {
      const tag = findLink((t) =>
        t.includes(`href="${SCENE}08-skull-favicon-${size}.png"`)
      );
      expect(tag).toMatch(/rel="icon"/);
      // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp -- size is a fixed numeric icon size in this test
      expect(tag).toMatch(new RegExp(`sizes="${size}x${size}"`));
      expect(tag).toMatch(/type="image\/png"/);
    }
  );

  it('links the 128 px skull as the apple-touch-icon', () => {
    const tag = findLink((t) =>
      t.includes(`href="${SCENE}08-skull-favicon-128.png"`)
    );
    expect(tag).toMatch(/rel="apple-touch-icon"/);
    expect(tag).toMatch(/sizes="128x128"/);
  });

  it('keeps /favicon.ico as the fallback icon', () => {
    const tag = findLink((t) => t.includes('href="/favicon.ico"'));
    expect(tag).toMatch(/rel="icon"/);
  });

  it('no longer links the moon SVG as an icon', () => {
    expect(appHtml).not.toContain('/landing/moon.svg');
  });
});

describe('web manifest icons', () => {
  it.each([128, 256, 512])(
    'lists the %i px skull PNG with matching sizes',
    (size) => {
      const icon = manifest.icons.find(
        (i) => i.src === `${SCENE}08-skull-favicon-${size}.png`
      );
      expect(icon).toBeDefined();
      expect(icon?.type).toBe('image/png');
      expect(icon?.sizes).toBe(`${size}x${size}`);
    }
  );

  it('no longer lists the moon SVG', () => {
    expect(manifest.icons.some((i) => i.src === '/landing/moon.svg')).toBe(
      false
    );
  });

  it('every listed icon file exists under web/static', () => {
    for (const icon of manifest.icons) {
      expect(
        existsSync(resolve(webRoot, 'static', icon.src.replace(/^\//, '')))
      ).toBe(true);
    }
  });
});

describe('skull favicon assets', () => {
  it.each([16, 32, 64, 128])('every head-linked PNG exists (%i px)', (size) => {
    expect(
      existsSync(
        resolve(webRoot, 'static/art/scene', `08-skull-favicon-${size}.png`)
      )
    ).toBe(true);
  });
});
