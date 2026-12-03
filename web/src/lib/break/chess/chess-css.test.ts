// CH03/CH04/CH06: the board sizes itself from content width AND viewport
// height, the squares/coords/move states speak Steel Night tokens, and the
// skull moves only on the compositor with a reduced-motion collapse.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(resolve(here, '../../../app.css'), 'utf8');
const botCss = readFileSync(
  resolve(here, '../../../routes/break/bot/+page.svelte'),
  'utf8'
);
const skullCss = readFileSync(resolve(here, 'SkullSentinel.svelte'), 'utf8');

describe('chess board sizing (CH03)', () => {
  it('bounds the board by content width and viewport height', () => {
    const rule = css.match(/\.break-board\s*\{([^}]*)\}/);
    expect(rule, '.break-board rule').not.toBeNull();
    const body = rule?.[1] ?? '';
    expect(body).toMatch(/min\(/);
    expect(body).toMatch(/dvh|vh/);
    expect(body).toMatch(/%/);
    // Wide screens should get substantially more than the old 448px cap.
    const cap = body.match(/max-inline-size:\s*(\d+)px/);
    expect(cap, 'max-inline-size').not.toBeNull();
    expect(Number(cap?.[1])).toBeGreaterThanOrEqual(560);
  });

  it('floors the board so short viewports never collapse it to zero', () => {
    const rule = css.match(/\.break-board\s*\{([^}]*)\}/);
    const body = rule?.[1] ?? '';
    // 100dvh - 20rem is <=0 under a 320px-tall viewport; a clamp floor keeps
    // squares tappable and lets the page scroll instead.
    expect(body).toMatch(/clamp\(\s*(\d+)px/);
    const floor = body.match(/clamp\(\s*(\d+)px/);
    expect(Number(floor?.[1])).toBeGreaterThanOrEqual(240);
  });
});

describe('steel-night board theme (CH04)', () => {
  it('paints squares, frame and coordinates with semantic tokens', () => {
    for (const sel of ['square.white', 'square.black']) {
      const rule = css.match(
        new RegExp(
          `\\.cm-chessboard\\.steel-night [^}]*\\.${sel.replace('.', '\\.')}\\s*\\{([^}]*)\\}`
        )
      );
      expect(rule, sel).not.toBeNull();
      expect(rule?.[1], sel).toMatch(/fill:\s*var\(--/);
    }
    expect(css).toMatch(
      /\.cm-chessboard\.steel-night\.border-type-frame[^}]*\.border[^}]*fill:\s*var\(--/
    );
    expect(css).toMatch(
      /\.cm-chessboard\.steel-night[^}]*\.coordinate[^}]*fill:\s*var\(--/
    );
  });

  it('themes the move-state markers', () => {
    expect(css).toMatch(
      /\.cm-chessboard\.steel-night[^}]*\.marker-frame[^}]*stroke:\s*var\(--/
    );
    expect(css).toMatch(
      /\.cm-chessboard\.steel-night[^}]*\.marker-dot[^}]*fill:\s*var\(--/
    );
    // The last-move frame is a distinct primary type — it must read as a
    // deliberate highlight, not the ephemeral input frame.
    expect(css).toMatch(
      /\.cm-chessboard\.steel-night[^}]*\.marker-frame-primary[^}]*(stroke|fill):\s*var\(--/
    );
  });
});

describe('skull opponent motion (CH06)', () => {
  // test-change: chess-bot-v3 R2.4. The v3 spec replaces the 12 s skull-patrol with the
  // slower skull-sway weight shift (translateX ±3%, rotateY ±4deg, 8 to 10 s). This test
  // checked the replaced loop, so it now checks the sway the spec requires.
  it('sways side to side on the compositor instead of bouncing', () => {
    expect(skullCss).not.toMatch(/@keyframes skull-patrol/);
    const keyframes = skullCss.match(
      /@keyframes skull-sway\s*\{([\s\S]*?)\n {2}\}/
    );
    expect(keyframes, 'skull-sway keyframes').not.toBeNull();
    const props = [
      ...(keyframes?.[1].matchAll(/^\s+([a-z-]+)\s*:/gm) ?? [])
    ].map((m) => m[1]);
    expect(new Set(props)).toEqual(new Set(['transform']));
    // The sway moves laterally with a small turn. It must never become a vertical bounce.
    expect(keyframes?.[1]).toMatch(/translateX/);
    expect(keyframes?.[1]).toMatch(/rotateY/);
    expect(keyframes?.[1]).not.toMatch(/translateY/);
    const rule = skullCss.match(/\.skull-img\s*\{([^}]*)\}/);
    expect(rule, '.skull-img').not.toBeNull();
    expect(rule?.[1]).toMatch(/animation:\s*skull-sway\s+(8|9|10)s/);
  });

  it('leans the skull down toward the board and keeps it untouchable', () => {
    const rule = skullCss.match(/\.skull-img\s*\{([^}]*)\}/);
    expect(rule, '.skull-img').not.toBeNull();
    expect(rule?.[1]).toMatch(/rotateX\(-\d+deg\)/);
    const root = skullCss.match(/\.skull-sentinel\s*\{([^}]*)\}/);
    expect(root, '.skull-sentinel').not.toBeNull();
    expect(root?.[1]).toMatch(/pointer-events:\s*none/);
  });

  it('keeps the skull beside the board rather than obscuring pieces', () => {
    const rule = botCss.match(/\.skull-wrap\s*\{([^}]*)\}/);
    expect(rule, '.skull-wrap').not.toBeNull();
    const body = rule?.[1] ?? '';
    expect(body).toMatch(/pointer-events:\s*none/);
    expect(body).not.toMatch(/margin-bottom:\s*-/);
  });
});

describe('victory confetti (CH07)', () => {
  it('explodes outward from the centre instead of raining from the top', () => {
    const piece = botCss.match(/\.confetti i\s*\{([^}]*)\}/);
    expect(piece, '.confetti i').not.toBeNull();
    const body = piece?.[1] ?? '';
    // Every shard originates at the centre of the viewport and flies
    // outward along its own vector — no top-edge raindrop spawn.
    expect(body).toMatch(/left:\s*50%/);
    expect(body).toMatch(/top:\s*50%/);
    expect(body).not.toMatch(/top:\s*-/);
    const keyframes = botCss.match(
      /@keyframes confetti-[\w-]+\s*\{([\s\S]*?)\n {2}\}/
    );
    expect(keyframes, 'confetti keyframes').not.toBeNull();
    expect(keyframes?.[1]).not.toMatch(/translateY\(\s*110vh\s*\)/);
  });

  it('runs for at least three seconds in Halloween palette tokens', () => {
    const piece = botCss.match(/\.confetti i\s*\{([^}]*)\}/);
    expect(piece, '.confetti i').not.toBeNull();
    const duration = piece?.[1].match(
      /animation:\s*confetti-[\w-]+\s+([\d.]+)s/
    );
    expect(duration, 'confetti duration').not.toBeNull();
    expect(Number(duration?.[1])).toBeGreaterThanOrEqual(3);
    // Pumpkin candle, blood, witch-green and bone — not a generic rainbow.
    for (const token of ['--accent-candle', '--danger', '--success']) {
      expect(botCss).toContain(`var(${token}`);
    }
  });
});
