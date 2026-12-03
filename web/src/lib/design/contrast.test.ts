// dashboard-grimoire-v3 T69: contrast table over the Steel Night token pairs in the design "Contrast tokens" table
// (requirements 3.2, 3.3, 3.4). Colours are the hex values in docs/palette.md. Each row names the break it catches.
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';

const TOKENS = {
  bg: '#080d0e',
  surface: '#0f1719',
  raised: '#162226',
  border: '#23353a',
  borderStrong: '#33494f',
  text: '#e6e1d3',
  textMuted: '#9aa9a6',
  textSubtle: '#7d8d8b',
  accentMoss: '#8a9e8f',
  accentMossMuted: '#5d7265',
  accentCandle: '#d9a25b',
  success: '#7cc458',
  danger: '#e0675a',
  info: '#8fb3c0'
};

describe('contrastRatio helper', () => {
  it('gives 21 for black on white, the WCAG maximum', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 2);
  });

  it('gives 1 for a colour against itself', () => {
    expect(contrastRatio('#8a9e8f', '#8a9e8f')).toBeCloseTo(1, 5);
  });

  it('is symmetric in its two arguments', () => {
    expect(contrastRatio(TOKENS.text, TOKENS.surface)).toBeCloseTo(
      contrastRatio(TOKENS.surface, TOKENS.text),
      10
    );
  });

  it('expands #rgb shorthand to the same value as #rrggbb', () => {
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(
      contrastRatio('#ffffff', '#000000'),
      10
    );
  });

  it('rejects a value that is not a hex colour', () => {
    expect(() => contrastRatio('steel', '#000000')).toThrow();
  });
});

describe('Steel Night text pairs reach 4.5:1 (requirement 3.2)', () => {
  const textPairs: [string, string, string][] = [
    ['body text on surface', TOKENS.text, TOKENS.surface],
    ['muted text on surface', TOKENS.textMuted, TOKENS.surface],
    ['muted text on raised', TOKENS.textMuted, TOKENS.raised],
    ['subtle text on surface', TOKENS.textSubtle, TOKENS.surface],
    ['subtle text on raised', TOKENS.textSubtle, TOKENS.raised],
    ['primary button ink on candle', TOKENS.bg, TOKENS.accentCandle],
    ['solved text on surface', TOKENS.success, TOKENS.surface],
    ['failure text on surface', TOKENS.danger, TOKENS.surface],
    ['failure text on raised', TOKENS.danger, TOKENS.raised],
    ['moss label on raised', TOKENS.accentMoss, TOKENS.raised],
    ['candle label on raised', TOKENS.accentCandle, TOKENS.raised],
    ['info label on raised', TOKENS.info, TOKENS.raised]
  ];

  for (const [name, fg, bg] of textPairs) {
    it(`${name} is at least 4.5:1`, () => {
      expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('matches the palette ratio for body text on surface (13.90)', () => {
    expect(contrastRatio(TOKENS.text, TOKENS.surface)).toBeCloseTo(13.9, 1);
  });
});

describe('focus and control boundaries reach 3:1 (requirements 3.3, 3.4)', () => {
  it('control boundary moss-muted on surface is at least 3:1', () => {
    expect(
      contrastRatio(TOKENS.accentMossMuted, TOKENS.surface)
    ).toBeGreaterThanOrEqual(3);
  });

  it('candle focus ring on the page background is at least 3:1', () => {
    expect(
      contrastRatio(TOKENS.accentCandle, TOKENS.bg)
    ).toBeGreaterThanOrEqual(3);
  });

  it('candle focus ring on the surface is at least 3:1', () => {
    expect(
      contrastRatio(TOKENS.accentCandle, TOKENS.surface)
    ).toBeGreaterThanOrEqual(3);
  });
});

describe('decorative border tokens stay out of control boundaries (requirement 3.4)', () => {
  it('--border is below 3:1 on the surface, so it cannot outline a control', () => {
    expect(contrastRatio(TOKENS.border, TOKENS.surface)).toBeLessThan(3);
  });

  it('--border-strong is below 3:1 on the surface, so it cannot outline a control', () => {
    expect(contrastRatio(TOKENS.borderStrong, TOKENS.surface)).toBeLessThan(3);
  });
});

// workspace-v3 T29: rows from the workspace "Contrast tokens" table (pipeline labels, verdict tags, rail speech
// bubble, ghost card text, meter markers, primary button, focus ring). A tag pair that fails its text rule falls
// back to the --raised background; these rows decide which pairs need that fallback.
describe('workspace-v3 rows reach 4.5:1 for text and 3:1 for controls (requirements 4.2 to 4.5)', () => {
  const textRows: [string, string, string, number][] = [
    ['rail speech bubble text on bg (14.96)', TOKENS.text, TOKENS.bg, 14.96],
    [
      'ghost card muted text on raised (6.66)',
      TOKENS.textMuted,
      TOKENS.raised,
      6.66
    ],
    ['pipeline label muted on surface', TOKENS.textMuted, TOKENS.surface, 7.43],
    ['pass verdict tag on success-bg', TOKENS.success, '#1f3a1c', 5.89],
    ['fail verdict tag on danger-bg', TOKENS.danger, '#3a1714', 4.77],
    ['info chip text on raised', TOKENS.info, TOKENS.raised, 7.26]
  ];

  for (const [name, fg, bg, expected] of textRows) {
    it(`${name} is at least 4.5:1`, () => {
      const ratio = contrastRatio(fg, bg);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeCloseTo(expected, 1);
    });
  }

  it('meter marker moss-muted on surface is at least 3:1', () => {
    expect(
      contrastRatio(TOKENS.accentMossMuted, TOKENS.surface)
    ).toBeGreaterThanOrEqual(3);
  });

  it('primary button ink on candle is at least 4.5:1 (matches 8.63)', () => {
    expect(contrastRatio(TOKENS.bg, TOKENS.accentCandle)).toBeCloseTo(8.63, 1);
  });

  it('focus ring candle on raised is at least 3:1', () => {
    expect(
      contrastRatio(TOKENS.accentCandle, TOKENS.raised)
    ).toBeGreaterThanOrEqual(3);
  });
});
