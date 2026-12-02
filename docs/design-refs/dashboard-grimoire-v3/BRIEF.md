# Brief: spec `dashboard-grimoire-v3` (dashboard + Grimoire problems page)

Owner: Brighton Dube. Written 2 Dec 2026. Deadline for the implemented spec: **5 Dec 2026 00:00 SAST**.
This brief is the source for Kiro's spec. Kiro writes `requirements.md`, `design.md` and `tasks.md`
in `.kiro/specs/dashboard-grimoire-v3/`. Where this brief conflicts with any reference below, **this brief wins**.

## Goal
Rebuild the signed-in **dashboard** (`/dashboard`) and the **Grimoire** problems page (`/problems`) to the
approved v3 look: the Halloween costume is visible (art has its own stage, text sits on solid surfaces),
with the refinements below applied, using **real data only**. The earlier `dashboard-redesign` spec
stays as history and must not be edited; this spec supersedes its visual layout, and keeps its data
contracts (UTC activity days, `/api/dashboard` extension, submissions history) unless a change is additive.

## Visual references (in this folder)
- `refs/dashboard-approved-2026-12-01.jpg`: newest approved dashboard (1440x900). **Exception:** its page
  titles ("Tonight's ritual: The Calm Gaps") are drawn in Creepster; that is overridden by the font rule below.
- `refs/dashboard-v3.png`: approved v3 dashboard mockup (same layout).
- `refs/grimoire-v3.png`: approved v3 Grimoire mockup. Its Creepster title "Grimoire." is likewise overridden.
- `refs/refinement-review-2026-12-01.md`: the 12 refinements with numbers (type scale, motion budget,
  hero sizing, heatmap, Grimoire rows, states, responsive). Use its numbers where this brief adopts an item.
- `refs/v3-design-notes-2026-12-01.md`: v3 rationale. Its timer-driven Familiar reactions and Creepster
  titles are superseded.
- Mockup numbers (18/200 solved, 6-day streak, problem names, submissions) are illustrative only.

## Fixed decisions
1. **Fonts:** Creepster (`--font-wordmark`) on the COUNTERSPELL logo/wordmark only. Page titles such as
   "Tonight's ritual" and "Grimoire" use Geist (heading weight 600). Numbers and code use JetBrains Mono.
   Type scale: page title 32/40, featured problem 28/36, section 18/26, body 15/24, supporting 13/20, code 14/22.
2. **Palette:** existing Steel Night tokens in `web/src/app.css` / `docs/palette.md` only. Dark text on amber
   primary buttons. Never status by colour alone.
3. **Familiar:** gentle idle loop (about 5 s bob, at most 4 px) plus **one** reaction (800-1200 ms) per real run
   result (verdict). No timer-driven mood changes. Its mood/speech reflects the real latest verdict.
   Use the existing Familiar art and component under `web/src/lib/familiar/` and `web/static/art/familiar/`.
4. **Scene art:** clean SVG shapes plus the layered scene assets in `web/static/art/scene/`, placed and
   animated as `web/static/art/scene/ANIMATION-NOTES.md` describes (z-order, positions in %, CSS keyframes,
   reduced-motion). Bats are the SVGs `06a`-`06d`; everything else is the painted WebP layers.
   Use the existing wraith from `web/static/art/creatures/` (`wraith-pale` in the dashboard hero,
   `wraith-green` in the Grimoire header band, as in the references). Durations may be stretched to fit the
   motion budget below (keyframes unchanged).
5. **Favicon:** the skull favicon `web/static/art/scene/08-skull-favicon-*.png` (16, 32, 64, 128, 256, 512) in
   the app head and web manifest; keep `favicon.ico` as a fallback unless replacing it is trivial and safe.
6. **No video files** on these pages (no `.webm`/`.mp4`). CSS/SVG motion only. GSAP stays limited to the
   landing page and the Familiar (`.kiro/steering/frontend.md`).
7. **Loading:** lazy-load images (`loading="lazy"`, `decoding="async"`, explicit width/height or aspect-ratio
   boxes so nothing shifts). Every async component (dashboard data, heatmap, submissions, catalogue) has a
   loading placeholder (skeleton matching the final layout).
8. **Real data only**, with themed empty states. No fabricated streaks, counts, verdicts, tags or progress.
   If a needed field is missing from an API, extend it additively (backward compatible) with tests, or
   show less; never invent it.

## Adopt now (in scope)
- **Contrast/a11y:** WCAG AA (4.5:1 text, 3:1 large text and essential boundaries), opaque surfaces behind body
  text, visible 2 px candle-amber focus ring with 3 px offset, keyboard access everywhere, accessible names,
  live regions only for meaningful changes.
- **Motion budget + reduced motion:** fog drift >= 12 s; floating ghost 8 s, 6-10 px; bats about one crossing
  per 11 s; candles 4 s glow; lantern 6 s, max +/-2 deg; Familiar per item 3. Cap simultaneous decorative loops
  per screen, pause when off-screen or tab hidden, transform/opacity only. `prefers-reduced-motion: reduce`
  stops all loops and shows still art, expressions and status (static pose per ANIMATION-NOTES).
- **Real run states plus empty/loading/error states** (dashboard: no activity = unlit candle + first-spell
  invitation; no submissions = sleeping Familiar; Grimoire: no matches = empty grimoire + clear filters;
  loading = skeleton rows; API/network error = themed message + retry).
- **Type scale** (decision 1).
- **Hero sizing:** at 1440x900, hero 1200 px wide, 260-280 px high, 32 px padding, text zone ~55%, art zone ~45%,
  buttons 40-44 px with >= 24 px below; Familiar speech bubble stays inside the art zone.
- **Heatmap tooltips:** "Candle ledger" keeps the GitHub-style grid; accessible tooltips with date, distinct
  problems, accepted solutions and attempts; keyboard navigation and touch selection; text alternative list;
  month labels aligned to real dates; today's ring distinct from intensity and focus; 20-22 px cells at 6 months.
- **Grimoire status icons with no padlock look:** themed unsolved / attempted / solved icons (candle family:
  unlit, smouldering, lit) with accessible names and tooltips; nothing that resembles a lock or tombstone.
- **Filter chips:** visible active-filter chips, matching-result count, clear-all; search auto-expands
  matching schools; full topic list expandable.
- **Responsive basics:** >= 1280 full layout; 1024-1279 narrower margins; 768-1023 stacked dashboard sections and
  collapsible catalogue sidebar; < 768 single column, heatmap defaults to 3 months, 16 px padding, 44 px targets.
- Also from the review where cheap: one stats strip with a difficulty breakdown that cannot be read as overall
  completion; 60 px submission rows; concept chips link into Grimoire filters; extra challenges as real rows;
  Grimoire rows 58-64 px, whole row clickable, difficulty right-aligned.

## Deferred until after 5 Dec (out of scope; list them in requirements as deferred)
Draggable dividers, mobile tabbed workspace, persisted filters, animations toggle (setting).
(The workspace page itself is out of scope for this spec.)

## Engineering constraints
- SvelteKit static adapter, Svelte 5 runes, Bits UI, Tailwind 4, existing components and tokens
  (`.kiro/steering/frontend.md`, Impeccable skill). Follow `.kiro/steering/tdd-and-quality.md`: strict TDD,
  vitest/component tests, a11y checks, reduced-motion tests.
- Tasks must be small enough for **claude-haiku-5.5** to implement one at a time with TDD, ordered so the
  pages stay working after each task, and finish by the deadline. Include a final visual-verification task
  (Opus, screenshots at 1440x900, 1024 and 390 wide, plus reduced-motion) compared with the references.
- Branch `dashboard-grimoire-v3`; one spec on this branch. `web/static/art/scene/` is part of this spec's assets.
