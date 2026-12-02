import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Regression guard (L03): every landing overlay must be a WebP that declares an alpha channel.
// Commit 89054cde swapped the overlays for AVIF files without alpha, which rendered as black blocks.

const HERO_SOURCE = readFileSync(
  resolve(import.meta.dirname, 'Hero.svelte'),
  'utf8'
);
const STATIC_ROOT = resolve(import.meta.dirname, '../../../static');

/**
 * Returns the `src` of every overlay `<img>` in Hero.svelte: a `layer-*` image drawn from `/art/fx/`.
 * The flat `/landing/*.svg` layers are the poster fallback, not overlays, so they are not WebP by design.
 */
function overlaySources(source: string): string[] {
  const imgTags = source.match(/<img\b[^>]*>/g) ?? [];
  return imgTags
    .filter((tag) => /class="[^"]*\blayer-[\w-]+/.test(tag))
    .map((tag) => /\bsrc="([^"]+)"/.exec(tag)?.[1] ?? '')
    .filter((src) => src.startsWith('/art/fx/'));
}

/**
 * Reads the RIFF/WEBP header and reports whether the image declares alpha.
 * VP8X: the alpha flag is bit 4 (0x10) of the flags byte at offset 20.
 * VP8L: the alpha_is_used bit is bit 28 of the little-endian 32-bit field at offset 21.
 */
function declaresAlpha(bytes: Buffer): boolean {
  if (bytes.toString('ascii', 0, 4) !== 'RIFF') return false;
  if (bytes.toString('ascii', 8, 12) !== 'WEBP') return false;
  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return (bytes[20] & 0x10) !== 0;
  if (chunk === 'VP8L') return ((bytes.readUInt32LE(21) >>> 28) & 1) === 1;
  return false;
}

function webpHeader(chunk: 'VP8X' | 'VP8L', fill: (b: Buffer) => void): Buffer {
  const bytes = Buffer.alloc(32);
  bytes.write('RIFF', 0, 'ascii');
  bytes.write('WEBP', 8, 'ascii');
  bytes.write(chunk, 12, 'ascii');
  fill(bytes);
  return bytes;
}

describe('declaresAlpha header check', () => {
  it('accepts a VP8X file with the alpha flag set', () => {
    expect(declaresAlpha(webpHeader('VP8X', (b) => (b[20] = 0x10)))).toBe(true);
  });

  it('rejects a VP8X file without the alpha flag', () => {
    expect(declaresAlpha(webpHeader('VP8X', (b) => (b[20] = 0x00)))).toBe(
      false
    );
  });

  it('accepts a VP8L file whose alpha_is_used bit is set', () => {
    expect(
      declaresAlpha(
        webpHeader('VP8L', (b) => {
          b[20] = 0x2f;
          b.writeUInt32LE(1 << 28, 21);
        })
      )
    ).toBe(true);
  });

  it('rejects a VP8L file whose alpha_is_used bit is clear', () => {
    expect(
      declaresAlpha(
        webpHeader('VP8L', (b) => {
          b[20] = 0x2f;
          b.writeUInt32LE(0, 21);
        })
      )
    ).toBe(false);
  });

  it('rejects a non-WebP file such as AVIF', () => {
    const avif = Buffer.alloc(32, 0);
    avif.write('ftypavif', 4, 'ascii');
    expect(declaresAlpha(avif)).toBe(false);
  });
});

describe('landing overlay images declare alpha', () => {
  const sources = overlaySources(HERO_SOURCE);

  it('finds the four overlay layers in Hero.svelte', () => {
    expect(sources.sort()).toEqual(
      [
        '/art/fx/bat-swarm.webp',
        '/art/fx/embers.webp',
        '/art/fx/fog-layer-cold.webp',
        '/art/fx/smoke-plume-ash.webp'
      ].sort()
    );
  });

  it.each(sources)('%s is a WebP with an alpha channel', (src) => {
    expect(src.endsWith('.webp')).toBe(true);
    const bytes = readFileSync(resolve(STATIC_ROOT, src.slice(1)));
    expect(declaresAlpha(bytes)).toBe(true);
  });
});
