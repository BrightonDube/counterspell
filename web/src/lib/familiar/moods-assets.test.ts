// Checks the Familiar mood derivatives (Requirement 26.1, 26.4). It reads each WebP header to confirm the pixel
// size, and it checks that the mascot SVG points at the 256 px files.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const MOODS = ['1-furious', '2-angry', '3-uneasy', '4-pleased', '5-laughing'];

/** Reads width and height from a WebP header (VP8X, VP8 or VP8L). Throws when the bytes are not WebP. */
export function webpSize(bytes: Buffer): { width: number; height: number } {
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('not a WebP file');
  }
  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    const width = 1 + bytes.readUIntLE(24, 3);
    const height = 1 + bytes.readUIntLE(27, 3);
    return { width, height };
  }
  if (chunk === 'VP8 ') {
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    const b0 = bytes[21];
    const b1 = bytes[22];
    const b2 = bytes[23];
    const b3 = bytes[24];
    const width = 1 + (((b1 & 0x3f) << 8) | b0);
    const height = 1 + (((b3 & 0xf) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
    return { width, height };
  }
  throw new Error(`unknown WebP chunk ${chunk}`);
}

describe('Familiar mood derivatives', () => {
  for (const mood of MOODS) {
    for (const size of [256, 512]) {
      it(`${mood} has a ${size} px WebP derivative`, () => {
        const bytes = readFileSync(`${WEB_ROOT}static/art/familiar/moods/familiar-${mood}-${size}.webp`);
        expect(webpSize(bytes)).toEqual({ width: size, height: size });
      });
    }
  }

  it('points the mascot SVG at the 256 px files', () => {
    const svg = readFileSync(`${WEB_ROOT}static/familiar/jack-o-lantern.svg`, 'utf-8');
    for (const mood of MOODS) {
      expect(svg).toContain(`/art/familiar/moods/familiar-${mood}-256.webp`);
      expect(svg).not.toContain(`/art/familiar/moods/familiar-${mood}.webp`);
    }
  });
});
