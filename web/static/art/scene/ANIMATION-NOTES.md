# Counterspell scene — animation notes (paste into the Kiro spec)

Reference render: `preview.mp4` / `preview.gif` (1920×1080, 9 s seamless loop, 30 fps). Every number below is exactly what the preview shows. Stage = a 16:9 box (`aspect-ratio:16/9`) holding absolutely-positioned layers; all positions are given in px at 1920×1080 and as % of the stage so they scale with the box.

**Files** (all in `web/static/art/scene/`): WebP layers are transparent painted art; bats are SVG; sky is an opaque WebP.

## Z-order, position, size (bottom → top)

|   z | Layer                            | File(s)                                        | left / top (px @1920) | left / top (%) |          width (px) |           width (%) |
| --: | -------------------------------- | ---------------------------------------------- | --------------------- | -------------- | ------------------: | ------------------: |
|   1 | sky                              | `01-sky-1920.webp` (2560 for ≥2200px)          | 0 / 0                 | 0 / 0          |                1920 |                 100 |
|   2 | moon glow                        | duplicate of the moon image, blurred           | 140 / −20             | 7.29 / −1.85   |                 520 |               27.08 |
|   3 | moon                             | `02-moon-1024.webp` (1600 for DPR2)            | 140 / −20             | 7.29 / −1.85   |       520 (h≈511.2) |               27.08 |
|   4 | distant bats ×3                  | `06d-bat-distant.svg`                          | travels               | –              |        44 / 34 / 26 |  2.29 / 1.77 / 1.35 |
|   5 | fog far                          | `05a-fog-far-1920.webp`                        | −40 / 300             | −2.08 / 27.78  |        2000 (h≈409) |              104.17 |
|   6 | fog mid                          | `05b-fog-mid-1920.webp`                        | −90 / 450             | −4.69 / 41.67  |        2100 (h≈571) |              109.38 |
|   7 | tree left                        | `03a-tree-left-960.webp` (1440 for DPR2)       | −80 / 40              | −4.17 / 3.70   | 855.4 (height 1080) |               44.55 |
|   7 | tree right                       | `03b-tree-right-917.webp`                      | 1461.4 / 80           | 76.11 / 7.41   |  518.6 (height 980) |               27.01 |
|   8 | graves                           | `04-graves-fence-1920.webp` (2461 for ≥2200px) | 0 / 319               | 0 / 29.54      |        1920 (h≈791) |                 100 |
|   9 | spirit smoke (main + ghost copy) | `07-spirit-smoke-720.webp`                     | 823.2 / 170           | 42.88 / 15.74  |  353.5 (height 820) |               18.41 |
|  10 | bats near ×3                     | `06a/06b/06c-*.svg` (flap frames)              | travels               | –              |      260 / 150 / 96 | 13.54 / 7.81 / 5.00 |
|  11 | fog near                         | `05c-fog-near-1920.webp` (2560 for ≥2200px)    | −140 / 572            | −7.29 / 52.96  |        2200 (h≈598) |              114.58 |

Layer opacity (static): fog far 0.85, fog mid 0.80, fog near 0.75, smoke main 0.95, distant bats 0.90. Graves, sky: 1.0.
Tree pivot / smoke pivot: `transform-origin: 50% 100%` (bottom centre). Fog/trees/graves overflow the stage; the stage is `overflow:hidden`.

Dashboard hero: reuse the same layers on a stage scaled to cover the hero card; choose the crop anchor so the moon, left tree and smoke stay visible (to be confirmed against the approved dashboard screenshot when the hero is built). The pumpkin, ghost, laptop and speech bubble in that screenshot are UI overlays, not part of this scene.

## Animations (all `animation-iteration-count: infinite`; durations tile into the 9 s preview loop)

Use only `transform` and `opacity` (plus one `filter: brightness` on the moon). Add `will-change: transform` to animated layers only. Offsets are applied with a **negative `animation-delay`**.

### Moon glow + moon — 9 s, `ease-in-out`

```css
@keyframes moon-glow {
  0%,
  100% {
    opacity: 0.3;
  }
  50% {
    opacity: 0.8;
  }
}
@keyframes moon-lift {
  0%,
  100% {
    filter: brightness(1);
  }
  50% {
    filter: brightness(1.07);
  }
}
.moon-glow {
  filter: blur(70px) brightness(0) invert(1); /* white silhouette; tint via a rgb(190 208 245) mix-blend/backdrop, or use filter: drop-shadow(0 0 70px rgb(190 208 245)) on the moon copy */
  animation: moon-glow 9s ease-in-out infinite;
}
.moon {
  animation: moon-lift 9s ease-in-out infinite;
}
```

Glow colour `rgb(190,208,245)`, blur radius 70 px, opacity 0.30 ↔ 0.80 (sinusoidal in the preview).

### Fog (three parallax layers) — 9 s, `ease-in-out`, horizontal ping-pong

```css
@keyframes fog-drift {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(var(--a));
  }
  75% {
    transform: translateX(calc(var(--a) * -1));
  }
}
.fog-far {
  --a: 24px;
  animation: fog-drift 9s ease-in-out infinite;
  animation-delay: 0s;
}
.fog-mid {
  --a: 48px;
  animation: fog-drift 9s ease-in-out infinite;
  animation-delay: -2.25s;
}
.fog-near {
  --a: 90px;
  animation: fog-drift 9s ease-in-out infinite;
  animation-delay: -4.5s;
}
```

Parallax = far moves least (±24 px), near moves most (±90 px), each at a different phase. The fog banks have tapered transparent ends, so ping-pong (not a wrapping scroll) is intentional. For a calmer production feel the three durations may be scaled together (e.g. 18 s / 14 s / 11 s); the loop in `preview.mp4` is then no longer seamless but the keyframes are unchanged.

### Trees — 9 s, `ease-in-out`, pivot at the trunk base

```css
@keyframes sway-l {
  0%,
  100% {
    transform: rotate(0deg);
  }
  25% {
    transform: rotate(0.7deg);
  }
  75% {
    transform: rotate(-0.7deg);
  }
}
@keyframes sway-r {
  0%,
  100% {
    transform: rotate(0deg);
  }
  25% {
    transform: rotate(0.9deg);
  }
  75% {
    transform: rotate(-0.9deg);
  }
}
.tree-left {
  transform-origin: 50% 100%;
  animation: sway-l 9s ease-in-out infinite;
}
.tree-right {
  transform-origin: 50% 100%;
  animation: sway-r 9s ease-in-out infinite;
  animation-delay: -3.15s;
}
```

Graves: static, no animation.

### Spirit smoke — two copies of the same image

Main plume sways (4.5 s, sine), ghost copy rises and fades (9 s, linear):

```css
@keyframes smoke-sway {
  0%,
  100% {
    transform: translateX(0) rotate(0);
  }
  25% {
    transform: translateX(14px) rotate(2.5deg);
  }
  75% {
    transform: translateX(-14px) rotate(-2.5deg);
  }
}
@keyframes smoke-rise {
  0% {
    transform: translate(0, 60px) scale(1);
    opacity: 0;
  }
  50% {
    transform: translate(0, -25px) scale(1.04);
    opacity: 0.45;
  }
  100% {
    transform: translate(0, -110px) scale(1.08);
    opacity: 0;
  }
}
.smoke-main {
  transform-origin: 50% 100%;
  animation: smoke-sway 4.5s ease-in-out infinite;
}
.smoke-ghost {
  transform-origin: 50% 100%;
  animation: smoke-rise 9s linear infinite;
}
```

### Bats — flap by cycling frames, travel across the stage

Frame order per flap cycle: `06a` (up) → `06b` (mid) → `06c` (down) → `06b` (mid). Stack four `<img>` per bat and show each for 25 % of the flap period:

```css
@keyframes flap {
  0% {
    visibility: visible;
  }
  25%,
  100% {
    visibility: hidden;
  }
}
.bat img {
  position: absolute;
  inset: 0;
  visibility: hidden;
  animation: flap var(--fp) steps(1, end) infinite;
}
.bat .f1 {
  animation-delay: 0s;
}
.bat .f2 {
  animation-delay: calc(var(--fp) * 0.25);
}
.bat .f3 {
  animation-delay: calc(var(--fp) * 0.5);
}
.bat .f4 {
  animation-delay: calc(var(--fp) * 0.75);
} /* f1=06a f2=06b f3=06c f4=06b */
@keyframes bat-x-ltr {
  from {
    transform: translateX(calc(-1 * var(--s)));
  }
  to {
    transform: translateX(calc(100cqw + var(--s)));
  }
}
@keyframes bat-x-rtl {
  from {
    transform: translateX(calc(100cqw + var(--s)));
  }
  to {
    transform: translateX(calc(-1 * var(--s)));
  }
}
@keyframes bat-bob {
  0%,
  50%,
  100% {
    transform: translateY(0);
  }
  25% {
    transform: translateY(var(--bob));
  }
  75% {
    transform: translateY(calc(var(--bob) * -1));
  }
}
```

(`100cqw` needs `container-type:inline-size` on the stage.) Each bat is an outer wrapper (travel, `linear`) around an inner wrapper (bob, `ease-in-out`), around the four frames. Right-to-left bats are mirrored (`transform:scaleX(-1)` on the frames).

| Bat       | Size `--s` | Top (px @1920) | Direction | Cross time | Bob `--bob` / period | Flap `--fp` | Delay (travel) |
| --------- | ---------: | -------------: | --------- | ---------: | -------------------- | ----------: | -------------: |
| near A    |        260 |            190 | →         |        9 s | 26 px / 4.5 s        |      0.60 s |              0 |
| near B    |        150 |            330 | ←         |      4.5 s | 18 px / 2.25 s       |      0.45 s |        −1.35 s |
| near C    |         96 |            130 | →         |        3 s | 12 px / 1.5 s        |      0.30 s |         −1.8 s |
| distant 1 |         44 |             95 | ←         |        9 s | 6 px / 3 s, no flap  |           – |         −0.9 s |
| distant 2 |         34 |            165 | ←         |        9 s | 6 px / 3 s, no flap  |           – |        −4.05 s |
| distant 3 |         26 |            240 | ←         |        9 s | 6 px / 3 s, no flap  |           – |        −6.75 s |

Distant bats use the single `06d-bat-distant.svg` (static pose), opacity 0.9.

## prefers-reduced-motion

```css
@media (prefers-reduced-motion: reduce) {
  .scene *,
  .scene *::before,
  .scene *::after {
    animation: none !important;
    transition: none !important;
  }
  .moon-glow {
    opacity: 0.55;
  } /* mid-pulse, still */
  .fog-far,
  .fog-mid,
  .fog-near {
    transform: none;
  }
  .tree-left,
  .tree-right,
  .smoke-main {
    transform: none;
  }
  .smoke-ghost,
  .bat-distant {
    display: none;
  }
  .bat .f1,
  .bat .f3,
  .bat .f4 {
    display: none;
  } /* show only the mid-wing frame (06b) */
  .bat {
    visibility: visible;
  }
  .bat-near-a,
  .bat-near-b,
  .bat-near-c {
    transform: translateX(60cqw);
  } /* parked, not travelling */
}
```

The reduced-motion result is a single still composition (this is what the scene looks like with every `animation:none`). Also: pause animations while the stage is off-screen (`IntersectionObserver` → `animation-play-state: paused`) and when `document.hidden`; load layers with `loading="lazy"` and `decoding="async"` except the sky, and show the sky colour `#0d1214` as the placeholder while images load.

## Notes

- The preview was rendered with a Python compositor + ffmpeg (source kept box-side in `_preview-src/`); nothing depends on a browser.
- Sizes of the delivered assets and alpha checks: see `VERIFICATION.md`.
