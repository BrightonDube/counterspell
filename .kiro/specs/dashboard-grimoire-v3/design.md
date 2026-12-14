# Design: dashboard-grimoire-v3

## Overview

This design rebuilds the signed-in Dashboard (`/dashboard`) and the Grimoire catalogue (`/problems`) to the approved v3 look. It keeps every data contract from `dashboard-redesign` and adds five backward-compatible API fields. The painted scene from `web/static/art/scene/` gets its own stage on both pages, and all text sits on opaque Steel Night surfaces.

Authoritative inputs, in priority order: `docs/design-refs/dashboard-grimoire-v3/BRIEF.md`, this spec's `requirements.md`, `web/static/art/scene/ANIMATION-NOTES.md`, `refs/refinement-review-2026-12-01.md`, then the three reference images (with Creepster page titles overridden by Geist and all mockup numbers treated as illustrative).

### Working assumptions

The design follows the defaults of every open question in `requirements.md` until Brighton answers. In short:

| # | Question | Assumed default used in this design |
|---|---|---|
| 1 | Difficulty colours | Easy `--accent-moss`, Medium `--accent-candle`, Hard `--info`; never `--success` or `--danger`; always a text label |
| 2 | Dashboard mood source | New `familiar_mood` on `recent_judged_submissions`; null shows the neutral orange body and no mood name |
| 3 | Grimoire row description | Omitted |
| 4 | "NEW" badge | Omitted |
| 5 | "Continue" target | Newest `recent_submissions` problem whose catalogue status is `attempted`, else first `unattempted` in catalogue order; disabled when anonymous |
| 6 | New-result detection | Last-seen id in `localStorage` per user, checked on page load only; first visit stores the id and plays nothing |
| 7 | Sleeping Familiar | Neutral orange still with `filter: brightness(0.55) saturate(0.6)` (static) and a caption |
| 8 | Unlit candle and status icons | Inline SVG in Steel Night tokens |
| 9 | "Due tomorrow" | Not shown; only "N reviews due" |
| 10 | Catalogue cap | `total_published` added; a plain notice when it exceeds the rows returned |
| 11 | Raven on the Grimoire band | Not shown; `wraith-green` only |
| 12 | Loop cap | One Scene_Stage plus at most three other loop groups per page |

### What changes, in one list

1. Server: `GET /api/dashboard` gains `solved.published_total`, `activity_stats[].attempts`, `recent_judged_submissions[].familiar_mood` and `.ghost_found`. `GET /api/problems` gains `total_published`.
2. Web, shared: a `SceneStage` component, a motion controller module, a `CandleStatusIcon` set, a `Skeleton` primitive, a typed catalogue client and parser, and a pure `randomUnsolved` picker.
3. Web, Dashboard: `DashboardScreen.svelte` is re-composed from new panel components (Hero, StatsStrip, CandleLedger, RecentSubmissions, ExtraChallenges). The data loading and four phases stay.
4. Web, Grimoire: `routes/problems/+page.svelte` becomes a thin route around a new `GrimoireScreen.svelte`, backed by a pure catalogue view model and a pure filter model.
5. Shell: the skull favicon and manifest icons.

## Architecture

```mermaid
flowchart TD
  subgraph Server["counterspell-server (Axum)"]
    DQ["dashboard/query.rs<br/>DASHBOARD_SQL (one statement)"]
    CR["catalogue/read.rs<br/>list_problems + count_published"]
  end
  subgraph Web["web/src (SvelteKit static, Svelte 5)"]
    subgraph Shared
      SS[SceneStage.svelte]
      MC["motion.svelte.ts<br/>(reduced, hidden, onscreen)"]
      CI[CandleStatusIcon.svelte]
      SK[Skeleton.svelte]
      CC["catalogue/client.ts + types.ts"]
      RU[random-unsolved.ts]
    end
    subgraph Dashboard["/dashboard"]
      DS[DashboardScreen.svelte]
      H[DashboardHero.svelte]
      DF[DashboardFamiliar.svelte]
      SEEN[familiar/seen-result.ts]
      ST[StatsStrip.svelte]
      CL[CandleLedger.svelte]
      LN[ledger-nav.ts]
      RS[RecentSubmissions.svelte]
      XC[ExtraChallenges.svelte]
    end
    subgraph Grimoire["/problems"]
      GS[GrimoireScreen.svelte]
      GB[GrimoireHeaderBand.svelte]
      GSB[GrimoireSidebar.svelte]
      GT[GrimoireToolbar.svelte + FilterChips.svelte]
      GL[GrimoireList.svelte]
      CVM[catalogue-view.ts]
      FM[filters.ts]
    end
  end
  DQ -->|GET /api/dashboard| DS
  CR -->|GET /api/problems| CC
  CC --> GS
  CC -->|on click| RU
  DS --> H & ST & CL & RS & XC
  H --> SS & DF
  DF --> SEEN
  CL --> LN
  GS --> GB & GSB & GT & GL
  GB --> SS
  GL --> CI
  GS --> CVM & FM
  SS --> MC
  DF --> MC
  DS -->|streak + continue| GS
```

### Data flow

- Dashboard: `DashboardScreen` keeps its existing `load` prop and the four phases (`loading`, `signed_out`, `error`, `ready`). In `ready` it passes slices of the parsed `DashboardView` to each panel as props. Panels are pure renderers of props plus local UI state. No panel fetches data, except `DashboardHero`'s "Random unsolved" button, which calls the catalogue client on click (Requirement 10.4).
- Grimoire: `GrimoireScreen` loads the catalogue through the new typed client. When `session.status === 'signed_in'`, it also loads the dashboard (for the streak nudge and "Continue"). The two requests are independent. A dashboard failure never blocks the catalogue (Requirement 18.5).
- All derivation (counts, grouping, filtering, sorting, heatmap cells, tooltips, mood images, reaction decisions) lives in plain `.ts` modules with no Svelte imports, so each is unit- and property-testable.

### Svelte 5 runes

- `$props()` for every panel. Props are typed interfaces exported from each module's `.ts` sibling.
- `$state` / `$state.raw` for page phase (`$state.raw` for parsed responses, as `DashboardScreen` does today), filter state, focused heatmap cell, tooltip target, expanded schools.
- `$derived` / `$derived.by` for every view model: `buildCatalogueView(problems, filters)`, `buildContributionHeatmap(...)`, `stripModel(view)`, `familiarModel(latest)`.
- `$effect` only at the edges: the initial load, the `IntersectionObserver` and `visibilitychange` wiring in the motion controller, reading `?concept=` once, the `/` keyboard shortcut, and writing the Seen_Result_Marker after a reaction is scheduled. Each `$effect` returns its cleanup.

### Data sources per element

The data map in `requirements.md` (section "Data map") is the binding source table. This design implements it without change. The only derived values are:

| Derived value | Function | Inputs |
|---|---|---|
| Active days, trailing 12 months | `summariseActivity(stats, today)` (extended to take `today`) | `activity_stats[].date` |
| Difficulty breakdown widths | `difficultyDistribution` (existing) | `solved.by_difficulty` |
| Featured problem and reason | `selectPrimaryAction` (existing) | `review_summary`, `suggested_challenges`, `weak_concepts` |
| Extra challenge rows | `selectPrimaryAction(...).secondary` (existing) | `suggested_challenges` |
| School groups, counts, topic counts, mastered N | `buildCatalogueView` | `problems[]` |
| Continue target | `continueTarget(recent, problems)` | `recent_submissions[]`, `problems[].status` |
| Random unsolved | `pickRandomUnsolved(problems, rng)` | `problems[].status` |

### Existing components: reuse, replace, retire

| Component | Decision | Reason |
|---|---|---|
| `lib/dashboard/DashboardScreen.svelte` | Rewritten in place (same file, same `load` prop, same phases) | Keeps route and tests' entry point; layout replaced |
| `lib/dashboard/heatmap.ts` | Reused and extended (`attempts`, tooltip text, alt list) | Its UTC, leap-year and month-boundary behaviour is the contract (Requirement 12.11) |
| `lib/dashboard/ContributionHeatmap.svelte` | Replaced by `CandleLedger.svelte`; old file deleted in the same task that moves its tests (tests are moved and extended, not removed) | New keyboard model and tooltip |
| `lib/dashboard/PracticeCalendar.svelte`, `calendar.ts` | Left untouched if still imported elsewhere; otherwise retired with its tests moved only if behaviour moves | Check imports in the slice that removes it; never delete tests to make a build pass |
| `lib/dashboard/summary.ts`, `labels.ts`, `types.ts`, `client.ts` | Reused; `types.ts` and `summary.ts` extended additively | Contracts stay |
| `lib/familiar/AnimatedJacko.svelte` | Not used on these two pages (it ships `.webm`; Requirement 5.9). The file stays for other surfaces | No video on these pages |
| `lib/familiar/Familiar.svelte`, `mascot/` (GSAP) | Not used on the dashboard | The IDE mascot owns crack/laugh bursts tied to live run events. The dashboard needs a calmer still-based component |
| `lib/familiar/types.ts` `Mood` | Reused for `familiar_mood` typing | One mood type |
| `lib/art/AnimatedArt.svelte` | Not used on these pages | It can play `.webm` |
| `lib/art/ProgressRing.svelte` | Removed from the Grimoire (the ring reads as overall completion and uses success/danger for difficulty). The file stays | Requirement 11.6, open question 1 |
| `lib/shell/AppShell.svelte` | Reused unchanged (it already renders the Creepster wordmark) | Requirement 2.1 |
| `routes/problems/+page.svelte` | Reduced to `Seo` + `AppShell` + `GrimoireScreen` | Logic moves into testable modules |

## Components and Interfaces

### Shared: motion controller (`web/src/lib/motion/motion.svelte.ts`)

One small controller decides whether decorative loops run. It is shared by `SceneStage`, the wraith, the lantern, the candle glow and the Familiar idle bob.

```ts
// pure core, unit- and property-tested
export interface MotionInputs { reducedMotion: boolean; documentHidden: boolean; onScreen: boolean }
export function loopsRunning(i: MotionInputs): boolean {
  return !i.reducedMotion && !i.documentHidden && i.onScreen;
}
export function reactionAllowed(i: MotionInputs): boolean {
  return !i.reducedMotion; // a reaction never plays under reduced motion (Req 7.1)
}

// runes wrapper used by components
export function createMotion(element: () => HTMLElement | undefined): {
  readonly running: boolean;      // $derived(loopsRunning(...))
  readonly reducedMotion: boolean;
};
```

- `reducedMotion` comes from `matchMedia('(prefers-reduced-motion: reduce)')` with a `change` listener.
- `documentHidden` comes from `document.hidden` and `visibilitychange`.
- `onScreen` comes from one `IntersectionObserver` per observed element (threshold 0). If `IntersectionObserver` is undefined (happy-dom, old browsers), `onScreen` defaults to `true` so the page still works.
- Components bind `data-motion={running ? 'on' : 'off'}` on their root. CSS does the rest: `[data-motion='off'] * { animation-play-state: paused }`. Under reduced motion the `@media (prefers-reduced-motion: reduce)` rules from ANIMATION-NOTES also apply, so the still composition holds even before JavaScript runs.

### Shared: `SceneStage.svelte` (`web/src/lib/scene/`)

Props:

```ts
interface SceneStageProps {
  /** 'hero' crops for the dashboard art zone; 'band' crops for the Grimoire header. */
  variant: 'hero' | 'band';
  /** Which near bats to include. Default ['a'] (motion budget, Req 6.4). */
  nearBats?: readonly ('a' | 'b' | 'c')[];
  /** Number of distant bats, 0–3. Default 1. */
  distantBats?: number;
}
```

Structure: a wrapper (`.scene-crop`) that is `position:absolute; inset:0; overflow:hidden; background:#0d1214`, containing the stage `.scene` with `aspect-ratio:16/9; container-type:inline-size; position:absolute; overflow:hidden`. Layers are `<img>` elements absolutely positioned from a single typed constant:

```ts
// web/src/lib/scene/layers.ts — values copied from ANIMATION-NOTES.md, tested against literals
export const SCENE_LAYERS = [
  { id: 'sky',        z: 1,  left: 0,     top: 0,     width: 100,    src: '01-sky-1920.webp',        srcset: '01-sky-1920.webp 1920w, 01-sky-2560.webp 2560w', eager: true },
  { id: 'moon-glow',  z: 2,  left: 7.29,  top: -1.85, width: 27.08,  src: '02-moon-1024.webp', srcset: '02-moon-1024.webp 1024w, 02-moon-1600.webp 1600w' },
  { id: 'moon',       z: 3,  left: 7.29,  top: -1.85, width: 27.08,  src: '02-moon-1024.webp', srcset: '02-moon-1024.webp 1024w, 02-moon-1600.webp 1600w' },
  // distant bats z 4 (travel, see below)
  { id: 'fog-far',    z: 5,  left: -2.08, top: 27.78, width: 104.17, src: '05a-fog-far-1920.webp', srcset: '05a-fog-far-1920.webp 1920w, 05a-fog-far-2384.webp 2384w', opacity: 0.85 },
  { id: 'fog-mid',    z: 6,  left: -4.69, top: 41.67, width: 109.38, src: '05b-fog-mid-1920.webp', srcset: '05b-fog-mid-1920.webp 1920w, 05b-fog-mid-2444.webp 2444w', opacity: 0.80 },
  { id: 'tree-left',  z: 7,  left: -4.17, top: 3.70,  width: 44.55,  src: '03a-tree-left-960.webp', srcset: '03a-tree-left-960.webp 960w, 03a-tree-left-1440.webp 1440w', origin: '50% 100%' },
  { id: 'tree-right', z: 7,  left: 76.11, top: 7.41,  width: 27.01,  src: '03b-tree-right-917.webp', origin: '50% 100%' },
  { id: 'graves',     z: 8,  left: 0,     top: 29.54, width: 100,    src: '04-graves-fence-1920.webp', srcset: '04-graves-fence-1920.webp 1920w, 04-graves-fence-2461.webp 2461w' },
  { id: 'smoke-main', z: 9,  left: 42.88, top: 15.74, width: 18.41,  src: '07-spirit-smoke-720.webp', srcset: '07-spirit-smoke-720.webp 720w, 07-spirit-smoke-960.webp 960w', opacity: 0.95, origin: '50% 100%' },
  { id: 'smoke-ghost',z: 9,  left: 42.88, top: 15.74, width: 18.41,  src: '07-spirit-smoke-720.webp', origin: '50% 100%' },
  // near bats z 10
  { id: 'fog-near',   z: 11, left: -7.29, top: 52.96, width: 114.58, src: '05c-fog-near-1920.webp', srcset: '05c-fog-near-1920.webp 1920w, 05c-fog-near-2560.webp 2560w', opacity: 0.75 }
] as const;
```

Every `<img>` gets `alt=""`, `aria-hidden="true"`, `draggable="false"`, `decoding="async"`, intrinsic `width`/`height` attributes from the asset (so the box is reserved before load), and `loading="lazy"` except `sky` (Requirement 8.1). `sizes` is computed from the variant: the stage width is known in CSS terms (`hero`: `min(540px, 45vw)`; `band`: `min(744px, 62vw)`; mobile: `100vw`), multiplied by the layer width percentage. A failed image fires `onerror`, which sets `hidden` on that layer only; the placeholder colour and other layers remain (Requirement 8.4).

**Crop anchors.**

- `hero`: the art zone is about 540 × 270 px at 1440 × 900. A 16:9 stage that covers it is 540 × 304 px. The stage is anchored `top: 0; left: 0`, so the bottom 34 px (graves foot and fog near) are cropped and the moon (top −1.85 %), left tree and smoke (42.9–61.3 %) stay visible (Requirement 5.5). Where the art zone is wider than tall × 16/9 (mobile, full width), the stage width is 100 % and it is anchored `top: -8%` so the moon still shows.
- `band`: the art zone is about 744 × 150 px. The cover stage is 744 × 418 px. It is anchored `top: -18%` so the band shows the moon, the tree canopy and the bat lane (top 6–30 % of the stage). The graves sit below the fold of the band.

The mask that fades art into the opaque text surface is on `.scene-crop`: `mask-image: linear-gradient(to right, transparent 0, #000 22%)` (hero, band). On mobile the hero mask runs top to bottom instead (`to bottom`, art above text, Requirement 20.5).

**Keyframes.** The CSS is copied verbatim from ANIMATION-NOTES (`moon-glow`, `moon-lift`, `fog-drift`, `sway-l`, `sway-r`, `smoke-sway`, `smoke-rise`, `flap`, `bat-x-ltr`, `bat-x-rtl`, `bat-bob`). Only durations change, as the notes allow:

| Layer | Notes duration | This design | Why |
|---|---|---|---|
| moon glow / moon | 9 s | 9 s | Within budget |
| fog far / mid / near | 9 s | 18 s / 14 s / 12 s | Requirement 6.2 (≥ 12 s), notes' suggested calmer set |
| trees | 9 s | 12 s | Calmer; same keyframes |
| smoke main / ghost | 4.5 s / 9 s | 9 s / 18 s | Calmer; same keyframes |
| near bat A | 9 s cross | 11 s cross, flap 0.6 s, bob 4.5 s | One crossing per ~11 s (Requirement 6.4) |
| near bats B, C | 4.5 s, 3 s | not rendered by default | One near bat at a time (Requirement 6.4) |
| distant bats | 9 s | one distant bat, 18 s | Keeps the sky alive without a second crossing rhythm |

Negative delays are kept proportional (each delay multiplied by the duration ratio), so the phase offsets from the notes hold. Only `transform`, `opacity` and the moon's `filter: brightness` animate (Requirement 6.1). `will-change: transform` is set on the animated layers only (fog ×3, trees ×2, smoke ×2, bat wrappers) and not on sky, graves or moon glow (Requirement 6.9). The glow uses `filter: drop-shadow(0 0 70px rgb(190 208 245))` on a static copy, with only its `opacity` animated; the blur filter itself never animates.

The bat flap uses `visibility` keyframes per the notes. `visibility` is a discrete property and is not composited, but it does not trigger layout; this is the notes' method and is accepted as an exception inside "transform and opacity only". If Brighton prefers strict opacity, `opacity: 1/0` with `steps(1,end)` gives the same frames (noted in Open questions).

**Reduced motion.** The `@media (prefers-reduced-motion: reduce)` block from ANIMATION-NOTES is copied verbatim, scoped to `.scene`. Near bat A is parked at `translateX(60cqw)` in the mid-wing frame `06b`, the smoke ghost and distant bats are hidden, and the moon glow is at 0.55.

### Shared: `Skeleton.svelte`

A box with a fixed size or aspect ratio and `background: var(--raised)`. Under reduced motion it has no shimmer. The existing `.skeleton` shimmer class in `app.css` is reused when motion is allowed; it is not a Decorative_Loop for the loop cap because it only exists while loading.

### Shared: candle status icons (`web/src/lib/grimoire/CandleStatusIcon.svelte`)

Inline SVG, 20 × 20 viewBox, `role="img"`, an `aria-label`, and a tooltip (Bits UI `Tooltip`, opens on hover and focus). Three shapes share one candle body (a rounded rect stick with a wick):

| Status | Accessible name | Shape | Tokens |
|---|---|---|---|
| `unattempted` | "Not attempted" | stick + wick, no flame | stroke `--text-subtle` |
| `attempted` | "Attempted" | stick + wick + a curled smoke wisp (open path above the wick) | stick `--text-muted`, wisp `--accent-candle` |
| `solved` | "Solved" | stick + wick + teardrop flame | stick `--text-muted`, flame fill `--success`, inner core `--accent-candle-glow` |
| `null` (anonymous) | "Sign in to track progress" | same as unattempted | `--text-subtle` |

The flame uses `--success` because solved is a success state (palette rule). No padlock, keyhole, chain or tombstone geometry is used (Requirement 16.2): the body is a narrow vertical stick, never a rounded-top slab. The flame flickers (opacity 0.85 ↔ 1, scaleY 0.96 ↔ 1) only on `.row:hover` and `.row:focus-visible`, and never under reduced motion (Requirement 6.10).

The mapping is a pure function `statusIcon(status): { kind, label }` so the names can be tested without rendering.

The empty-state unlit candle (Requirement 14.4) reuses the `unattempted` SVG at 64 px.

### Dashboard: `DashboardScreen.svelte`

```
DashboardScreen (load prop, phases)
├─ loading  → DashboardSkeleton (hero box, strip box, ledger box, submissions box)
├─ signed_out → existing message + sign-in link
├─ error    → ThemedError (message, "Try again" → refresh())
└─ ready
   ├─ DashboardHero        { primary, reviewDueCount, latest, userKey }
   │   ├─ text zone: title, chips, reason, "Start practice", "Random unsolved", due line
   │   └─ art zone: SceneStage variant=hero, wraith-pale, DashboardFamiliar
   ├─ StatsStrip           { solved, streak, activeDays12, reviewDue }
   ├─ div.lower (62:38)
   │   ├─ CandleLedgerPanel { activityStats, weakConcepts, today }
   │   │   ├─ CandleLedger
   │   │   ├─ Lantern prop (decorative, positioned on the panel's top-right corner outside the range controls)
   │   │   └─ ConceptChips (links to /problems?concept=slug)
   │   └─ RecentSubmissions { judged, active }
   └─ ExtraChallenges      { secondary }
```

`today` is computed once per load as the UTC date (`new Date().toISOString().slice(0,10)`) and passed down, so every panel uses the same day.

The page title text is "Tonight's ritual" (Geist 600 32/40). The featured problem title sits below it at 28/36. The reference's "Tonight's ritual: The Calm Gaps" one-liner is split into these two lines so the real title can be any length without wrapping the page title (an intentional difference to list in the visual check).

### Dashboard: `DashboardHero.svelte`

- Layout at ≥ 1280 px: `max-width:1200px; height: clamp(260px, …, 280px)`, padding 32 px, `grid-template-columns: 55fr 45fr`. The art zone is `position:relative` and holds the `SceneStage`, the wraith and the Familiar. The text zone has `background: var(--surface)` and sits over an opaque layer (Requirement 3.3).
- Buttons: 44 px high, `--accent-candle` background with `--bg` text for "Start practice"; `--raised` with `--border-strong` border for "Random unsolved". At least 24 px from the bottom edge.
- Reason sentence: `action.primary.supportText` from `selectPrimaryAction` (templated from codes, names and counts only; Requirement 1.4).
- Chips: difficulty chip (text plus neutral token per open question 1) and at most one concept chip (the first concept, or the review concept).
- Random unsolved: on click, `await loadCatalogue()`, then `pickRandomUnsolved(problems, Math.random)`. `null` result or a thrown error sets a local message ("Every spell is solved." / "The catalogue could not load.") in a `role="status"` span next to the button (Requirement 10.5). The button shows `aria-busy` while loading.
- Wraith: `wraith-pale.webp` at 96 px, absolutely positioned at right 6 % / top 10 % of the art zone, CSS float `translateY(0 → -8px)` over 8 s ease-in-out (Requirement 6.3).

### Dashboard: `DashboardFamiliar.svelte` and `familiar/seen-result.ts`

Rendering is still-based: the approved mood WebP stills (`/art/familiar/moods/familiar-{n}-{name}.webp`) or the neutral `/art/familiar/jack-o-lantern-orange-192.webp`. No GSAP and no `.webm`. Per Brighton's 15 Nov rule, moods are never faked by drawing over a single pumpkin.

Pure model:

```ts
// web/src/lib/familiar/dashboard-familiar.ts
export type DashboardFamiliarModel =
  | { kind: 'sleeping'; caption: string; src: string }               // no Latest_Result
  | { kind: 'result'; src: string; moodName: string | null; speech: string; srLabel: string };

export function familiarModel(latest: DashboardSubmission | null): DashboardFamiliarModel;
```

- `speech`: `"Your newest submission, {title}, was {verdict label}."` where the title is `problem.title` or `problemSlug`, and the verdict label comes from `runStatusLabel`. Nothing else is said; no personality line is invented (Requirement 9.1, 1.4).
- `moodName`: `MOOD_NAMES[familiar_mood]` or `null` (Requirement 9.2, 9.3).
- `srLabel`: `"Familiar: {verdict label}, {mood name}"` or `"Familiar: {verdict label}"` (Requirement 9.9).

New-result detection is a pure decision plus a thin storage adapter:

```ts
// web/src/lib/familiar/seen-result.ts
export interface SeenDecision { react: boolean; nextMarker: string | null }

/** Pure. `marker` is the stored id or null; `latestId` is the Latest_Result id or null. */
export function decideReaction(marker: string | null, latestId: string | null): SeenDecision {
  if (latestId === null) return { react: false, nextMarker: marker };   // nothing to react to
  if (marker === null)   return { react: false, nextMarker: latestId }; // first visit: store, stay calm
  if (marker === latestId) return { react: false, nextMarker: marker }; // already seen
  return { react: true, nextMarker: latestId };                          // genuinely new result
}

export interface MarkerStore { read(userKey: string): string | null; write(userKey: string, id: string): void }
export function localStorageMarkerStore(storage: Storage | undefined): MarkerStore; // try/catch, quota-safe
export const markerKey = (userKey: string) => `counterspell:familiar-seen:${userKey}`;
```

- `userKey` is the signed-in user's id from `session.user` (from `GET /api/me`). If no stable id is available, the store is skipped and no reaction plays (safe default).
- `DashboardFamiliar` runs `decideReaction` once on mount. If `react` is true and `reactionAllowed(motion)` is true, it sets `reacting = true`, adds the `.react` class (a single 1000 ms CSS keyframe: `scale 1 → 1.06 → 1`, `rotate 0 → -3deg → 2deg → 0`, plus the still's opacity cross-fade from the neutral body), and clears it on `animationend`. The marker is written immediately (not after the animation), so a reload mid-animation never replays it. Under reduced motion the marker is still written and the still is shown at once.
- There is no polling, no `setInterval` and no `setTimeout` that changes mood (Requirement 9.6). The only timer-free trigger is the page load.
- Idle bob: `translateY(0 → -4px)` over 5 s ease-in-out on a wrapper, gated by `data-motion` (Requirement 6.7).
- Speech bubble: `position:absolute` inside the art zone, `max-width: 220px`, `left: 46%`, `top: 28%`, `background: var(--text)` with `--bg` text (bone bubble as in the reference; 14.96:1). It never extends past the art zone (Requirement 9.8). On mobile it becomes a line of text below the art zone.
- Sleeping state: neutral still with a static CSS filter and the caption "The Familiar is asleep until your first run." (open question 7).

### Dashboard: `StatsStrip.svelte`

One bordered panel with five cells in a row (`grid-template-columns: repeat(4, 1fr) 1.4fr`). Each primary statistic uses JetBrains Mono 30/36 with a Geist 13/20 label (Requirement 11.2). Icons are the approved `objects/grimoire`, `objects/candle-flame-96`, `objects/crystal-ball-128`, `objects/hourglass` WebPs at 40 px with explicit `width`/`height`, `loading="lazy"`, `alt=""`.

- Spells solved: `solved.total` and, when present, `/ solved.published_total` in `--text-muted`.
- Day streak: `streak.current_days` + "days"; supporting line "Practised today" when `active_today`.
- Active days, 12 mo: `summariseActivity(stats, today).activeDays12Months`.
- Reviews due: `review_summary?.dueCount ?? 0`.
- Breakdown cell: heading "Solved by difficulty", a 6 px track whose segments fill only this cell, with widths from `difficultyDistribution` (relative to `solved.total`, not to the catalogue), plus `Easy n · Medium n · Hard n` text with shape markers (circle, diamond, triangle) so difficulty is not colour-only. All zero: empty track and "No spells solved yet" (Requirement 11.7).

`summariseActivity` gains a `today` argument and counts entries with `date > subtractUtcMonths(today, 12)` and `date <= today`. The old one-argument call sites are updated in the same task.

### Dashboard: `CandleLedger.svelte` and `ledger-nav.ts`

The grid reuses `buildContributionHeatmap(stats, today, range)`. Additions to `heatmap.ts`:

- `HeatmapActivityDay` and `HeatmapDay` gain `attempts: number | null` (null when the field is absent).
- `tooltipLines(day): string[]` returns `[date, "{n} distinct problems", "{n} accepted solutions", "{n} attempts" (only when attempts is not null)]`. Each line uses singular/plural forms. Every number comes from the day record.
- `ariaLabel` is rebuilt from the same parts, so the tooltip and the label can never disagree.
- `activeDayList(view): HeatmapDay[]` returns active, in-range, non-future days, newest first, for the text alternative (Requirement 12.9).

Rendering:

- The grid is `role="grid"` with `aria-label="Candle ledger, {range} months"` and seven `role="row"` rows (Mon–Sun), each with `role="gridcell"` buttons. The visible weekday labels are Mon, Wed, Fri, as in the reference.
- Cells: 21 px at 6 months, 11 px at 1 year, 21 px at 3 months; gap 3 px (Requirement 12.5). Intensity fills: 0 `--raised` with a `--border` outline, 1 `--accent-moss-deep`, 2 `--accent-moss-muted`, 3 `--accent-moss`, 4 `--accent-candle`. The reference shows amber as "Blazing"; this matches. Intensity is also in the label and the legend text, so it is not colour-only.
- Today: a 2 px dashed `--accent-candle-glow` inset ring drawn with an inner `box-shadow`/pseudo-element, shape-distinct from the solid 2 px focus outline at 3 px offset and from the filled intensity squares (Requirement 12.6).
- Month labels: positioned with `grid-column: {label.column + 2}` in a header row of the same grid template, so each label sits over the week containing day 1 of its month (Requirement 12.4; the existing model already computes `column`).
- Range control: a Bits UI `ToggleGroup` (single) with 3 months / 6 months / 1 year. Default from `matchMedia('(min-width: 768px)')` at mount: 6 if it matches, 3 otherwise (Requirement 12.2).
- Tooltip: one shared, absolutely positioned `role="tooltip"` element. The focused (or hovered, or tapped) cell gets `aria-describedby` pointing to it. It opens on `pointerenter`, `focus` and `click`/tap; it closes on `pointerleave`, `blur` and `Escape`. It sits on `--raised` with `--text`.
- Summary line: `view.summary` from the model (Requirement 12.10). Empty stats: the unlit candle and "Light your first candle: practise a spell." with a link to `/problems` (Requirement 12.12, 14.4).
- Text alternative: a `<details>` "List active days" containing an `<ol>` of `activeDayList` entries with the same lines as the tooltip.

Keyboard model (roving tabindex), pure in `ledger-nav.ts`:

```ts
export type NavKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End';
/** Cells are indexed column-major: index = week * 7 + weekday. `selectable[i]` is false for future days and days before the range. */
export function nextCell(index: number, key: NavKey, selectable: readonly boolean[]): number;
```

- Up/Down move ±1 within the week (previous/next day); Left/Right move ±7 (same weekday, previous/next week); Home/End go to the first/last selectable cell (Requirement 12.8).
- A move that lands on a non-selectable cell or outside the array keeps the current index.
- Exactly one cell has `tabindex="0"`: today on first render, then the last focused cell. All others have `tabindex="-1"`.

### Dashboard: `RecentSubmissions.svelte`, concept chips, `ExtraChallenges.svelte`

- Rows are 60 px (`min-height: 60px`; padding 12 px 16 px). Left: a 28 px verdict badge (check for accepted, cross for wrong answer, bolt for runtime error, hourglass for time limit, generic exclamation for others) with an `aria-hidden` icon; the verdict word is visible text on the right. Title (Geist 15/24), then `{lang} · {passed}/{total} tests` in JetBrains Mono 13/20. Right: verdict word coloured `--success` (accepted) or `--danger` (failures) and the finish time (`HH:MM`, or "Yesterday", or a UTC date) in `--text-muted`.
- `ghost_found === true` replaces the test count line with a ghost glyph and the text "ghost counterexample" (Requirement 13.5). When `ghost_found` is absent the line shows tests as usual.
- Active rows (from `active_submissions`) come first, with the lifecycle status word ("Queued", "Running", "Checking") and no verdict (Requirement 13.6). The run indicator pulses only while a row is active; it is not counted as a Decorative_Loop because it conveys state, and it is still under reduced motion.
- Footer link "Full history" to `/dashboard/submissions`.
- Empty (no judged and no active): the sleeping Familiar still at 72 px and "No runs yet. Open a spell and press Run." with a link to `/problems` (Requirement 14.5).
- Concept chips: `<a href="/problems?concept={encodeURIComponent(slug)}">` with the name and `failure_count` in JetBrains Mono and `aria-label="{name}, {n} failed attempts, open in Grimoire"`. Omitted when `weak_concepts` is empty (Requirement 13.9).
- Extra challenges: one `<ol>`, each row a single link (title, difficulty label with its shape marker, first concept), 56 px high.

### Grimoire: `GrimoireScreen.svelte`

```
GrimoireScreen
├─ GrimoireHeaderBand  { masteredLine | publishedCount, truncated }
│   └─ SceneStage variant=band, wraith-green
├─ div.layout (sidebar 228px | gutter 24px | catalogue)
│   ├─ GrimoireSidebar { schools, topics, filters, streakDays | null }
│   │   └─ candle streak nudge (candle-flame-96 still + CSS glow, 4 s)
│   └─ main
│       ├─ GrimoireToolbar { filters, matchCount, continueTarget, randomPool }
│       │   └─ FilterChips  { chips, onRemove, onClearAll }
│       └─ GrimoireList     { groups, expanded, onToggle }
│           └─ row: CandleStatusIcon, title, topic chips, difficulty
└─ states: GrimoireSkeleton | ThemedError(retry) | EmptyGrimoire(no published | no matches + clear)
```

The Grimoire uses `AppShell wide`, so the 1200 px content width matches the dashboard.

Typed client (new, `web/src/lib/catalogue/`):

```ts
export interface CatalogueProblem {
  slug: string; title: string; difficulty: Difficulty;
  track: { slug: string; name: string };
  concepts: { slug: string; name: string }[];
  status: 'solved' | 'attempted' | 'unattempted' | null;
}
export interface CatalogueList { problems: CatalogueProblem[]; totalPublished: number | null }
export function parseCatalogueList(raw: unknown): CatalogueList; // ContractError on bad shape; cap 200 rows
export function loadCatalogue(options?: RequestOptions): Promise<CatalogueList>; // getJson('/api/problems', ...)
```

The current page casts JSON without checks; this parser replaces that cast (Requirement 1.6).

Pure catalogue view model (`web/src/lib/grimoire/catalogue-view.ts`):

```ts
export interface SchoolGroup { slug: string; name: string; solved: number; total: number; rows: CatalogueProblem[] }
export interface CatalogueView {
  groups: SchoolGroup[];                 // after filtering; each school's rows sorted unsolved first
  schools: { slug: string; name: string; solved: number; total: number }[]; // from all problems
  topics: { slug: string; name: string; count: number }[];                  // from all problems, by count desc then name
  matchCount: number;
  masteredCount: number;                 // status === 'solved' over all loaded problems
}
export function buildCatalogueView(problems: readonly CatalogueProblem[], filters: FilterState): CatalogueView;
export function sortUnsolvedFirst(rows: readonly CatalogueProblem[]): CatalogueProblem[]; // stable
```

- Header progress line: signed in and `totalPublished !== null` → "{masteredCount} of {totalPublished} spells mastered" with a thin bar labelled the same; anonymous → "{totalPublished ?? problems.length} published spells" (Requirement 15.2, 15.3). If `totalPublished > problems.length`, a supporting line says "Showing the first {problems.length} spells." (open question 10).
- School header (collapsible, a `<button aria-expanded>`): school name, `solved / total` in JetBrains Mono, and a 90 px mini bar with `role="img"` and `aria-label="{solved} of {total} solved"`.
- Rows: one `<a>` per problem (single tab stop, whole row clickable, Requirement 15.6), `min-height: 60px`, `grid-template-columns: 32px minmax(0,1fr) auto 88px`. Title Geist 15/24 600. Topic chips are spans inside the link (not separate links). Difficulty right-aligned: a label with shape marker in the neutral tokens (open question 1).
- Column header row shows "Sorted: unsolved first" as static text (Requirement 15.7); sorting is fixed, so it is not a control.

Filter model (`web/src/lib/grimoire/filters.ts`):

```ts
export interface FilterState {
  search: string;                                   // trimmed on use, not on input
  difficulty: 'all' | 'easy' | 'medium' | 'hard';
  status: 'any' | 'unsolved' | 'solved';            // unsolved = unattempted | attempted
  school: string | null;                            // track slug
  topics: readonly string[];                        // concept slugs, AND semantics
}
export const DEFAULT_FILTERS: FilterState;
export function matches(p: CatalogueProblem, f: FilterState): boolean;
export type ChipKey = 'search' | 'difficulty' | 'status' | 'school' | `topic:${string}`;
export interface FilterChip { key: ChipKey; label: string; removeLabel: string }
export function activeChips(f: FilterState, names: NameLookup): FilterChip[];
export function removeChip(f: FilterState, key: ChipKey): FilterState;
export function clearAll(): FilterState;           // returns DEFAULT_FILTERS
export function applyConceptParam(f: FilterState, param: string | null, known: ReadonlySet<string>): FilterState;
export function expandedSchools(view: CatalogueView, f: FilterState, manual: ReadonlySet<string>): Set<string>;
```

- Combination: all parts are ANDed. Topics are ANDed with each other (a problem must carry every selected topic). Search matches title, track name or any concept name, case-insensitive, on the trimmed text (Requirement 17.2).
- Status with an anonymous caller: "Unsolved" matches every row whose status is not `solved` (null included), "Solved" matches none. The status control is disabled with the description "Sign in to filter by progress" for anonymous visitors, so the empty result is never surprising.
- Chips: one per non-default part, one per selected topic. Each chip has a remove button `aria-label="Remove filter: {label}"`. "Clear all" appears when at least one chip exists (Requirement 17.3, 17.4).
- Count: "{n} matching spells" in a `aria-live="polite"` `role="status"` element (Requirement 17.5). It updates only when `n` changes (a `$derived` number), so typing does not spam the region.
- Expansion: schools start expanded. With non-empty search, every school with a match is forced open (Requirement 17.6); the user's manual collapse set applies again when search is cleared.
- URL sync: read `?concept=` once on mount via `page.url.searchParams` and apply with `applyConceptParam` (Requirement 17.7, 17.8). The page does not write filters back to the URL or to storage, because persisted filters are deferred (Requirement 22.1). The `?concept=` link from the dashboard is the only URL input.
- Keyboard: a `keydown` listener on `window` focuses the search input when the key is `/`, no modifier is held, and the event target is not an `input`, `textarea`, `select` or `[contenteditable]` (Requirement 4.6). The search field shows a `/` key hint.

Buttons beside the toolbar:

- "Continue" (primary): `continueTarget(dashboard?.recentSubmissions ?? null, problems)` → slug or null. Null, anonymous, or dashboard failure → `disabled` with `aria-describedby` text ("Sign in to continue a spell", "No spell in progress"). Requirement 15.10, 17.10, 18.5.
- "Random unsolved": `pickRandomUnsolved(problems, Math.random)` over the loaded problems; disabled with a reason when the pool is empty or the caller is anonymous (anonymous has `status: null`; the pool is defined as `attempted | unattempted`, so anonymous visitors get a disabled button with "Sign in to pick an unsolved spell").

```ts
// web/src/lib/catalogue/random-unsolved.ts
export function unsolvedPool(problems: readonly CatalogueProblem[]): CatalogueProblem[];
export function pickRandomUnsolved(problems: readonly CatalogueProblem[], rng: () => number): CatalogueProblem | null;
// index = Math.min(pool.length - 1, Math.floor(rng() * pool.length)); rng is injected for tests
```

Sidebar: "All spells" entry plus one entry per school (button with `aria-pressed`, count `solved/total` in mono), "Topics" list with counts, first three shown and a "Show all topics ({n})" disclosure button (Requirement 15.8). The streak nudge shows "One spell a night keeps the streak alive. You're on {n} nights." only when signed in and the dashboard loaded; with `n = 0` it says "Light a candle tonight to start a streak." (Requirement 15.9). At 768–1023 px the sidebar is inside a `<details>` "Schools and topics" above the list (Requirement 20.3).

### Favicon and manifest

- `web/src/app.html`: replace the moon icon link with
  ```html
  <link rel="icon" type="image/png" sizes="16x16" href="/art/scene/08-skull-favicon-16.png" />
  <link rel="icon" type="image/png" sizes="32x32" href="/art/scene/08-skull-favicon-32.png" />
  <link rel="icon" type="image/png" sizes="64x64" href="/art/scene/08-skull-favicon-64.png" />
  <link rel="apple-touch-icon" sizes="128x128" href="/art/scene/08-skull-favicon-128.png" />
  <link rel="icon" href="/favicon.ico" sizes="any" />
  ```
  `favicon.ico` stays in `web/static/` as the fallback (Requirement 21.3). The moon SVG link is removed from the head only; the file stays.
- `web/static/manifest.webmanifest`: `icons` lists the 128, 256 and 512 PNGs with `"type": "image/png"` and matching `sizes`, plus a 512 entry with `"purpose": "maskable"` only if the art has a safe margin (otherwise `"any"` only). The moon SVG entry is removed.
- CSP: the Caddyfile already allows `img-src 'self'` and `manifest-src 'self'`, and the server serves `web/build` statically, so no header change is needed (Requirement 21.4). A test checks that the files exist in the build output.

### Responsive layout

| Viewport | Dashboard | Grimoire |
|---|---|---|
| ≥ 1280 (checked at 1440 × 900) | Content 1200 px; hero 55:45, 260–280 px; stats strip in one row; lower split 62:38 | Band 150–160 px; sidebar 228 px + 24 px gutter + list |
| 1024–1279 (checked at 1024) | Same structure, outer margin 24 px; hero height grows to fit (≤ 300 px); lower split 60:40 | Sidebar 208 px; topic chips truncate to first two plus "+n" |
| 768–1023 | Hero keeps two zones; stats strip 3 + 2 rows; ledger and submissions stacked | Sidebar collapses into a `<details>` above the list |
| < 768 (checked at 390) | Single column, 16 px padding; hero art zone (180 px) above text; bubble as a text line under the art; stats strip 2-column grid with breakdown on its own row; ledger defaults to 3 months and scrolls horizontally inside its panel only; targets ≥ 44 × 44 | Single column; toolbar wraps; filter chips wrap; row grid becomes status + title/topics + difficulty under title |

The ledger at 3 months is 14 weeks × 24 px = 336 px plus labels, which fits 390 px less 32 px padding; the 6-month and 1-year ranges scroll inside the panel (`overflow-x: auto` on the grid wrapper, not the page), so the page never scrolls horizontally (Requirement 20.7).

### Contrast tokens

All values from `docs/palette.md` (ratios computed there).

| Use | Foreground / background | Ratio | Rule |
|---|---|---|---|
| Body and headings | `--text` on `--surface` | 13.90 | ≥ 4.5 |
| Secondary text, timestamps | `--text-muted` on `--surface` / `--raised` | 7.43 / 6.66 | ≥ 4.5 |
| Captions, placeholders | `--text-subtle` on `--surface` / `--raised` | 5.23 / 4.69 | ≥ 4.5 |
| Primary button | `--bg` on `--accent-candle` | 8.63 | ≥ 4.5 |
| Accepted / solved text | `--success` on `--surface` | 8.55 | ≥ 4.5 |
| Failure text | `--danger` on `--surface` / `--raised` | 5.41 / 4.85 | ≥ 4.5 |
| Easy / Medium / Hard labels | `--accent-moss` / `--accent-candle` / `--info` on `--raised` | 5.71 / 7.18 / 7.26 | ≥ 4.5 |
| Focus ring | `--focus` on `--bg` / `--surface` | ≥ 7 | ≥ 3 |
| Control boundaries (inputs, toggles, chips) | `--accent-moss-muted` on `--surface` | 3.51 | ≥ 3 |
| Speech bubble | `--bg` on `--text` | 14.96 | ≥ 4.5 |
| Ledger cell outline (intensity 0) | `--border-strong` on `--surface` | 1.91 | decorative; the cell is also identified by its label and position, and the unlit state is named in the legend |

`--border` and `--border-strong` are below 3:1, so interactive controls use `--accent-moss-muted` borders (Requirement 3.2 "essential control boundaries"). The focus outline rule becomes `outline: 2px solid var(--focus); outline-offset: 3px` for these two pages' components (the global rule is 2 px offset; the pages override locally to avoid changing other pages, Requirement 4.1).

## Data Models

### Server: `GET /api/dashboard` additions

`crates/server/src/dashboard/types.rs`:

```rust
pub struct SolvedSummary {
    pub total: u32,
    pub by_difficulty: DifficultyCounts,
    /// Count of problems with publication_state = 'published'. Public catalogue data.
    pub published_total: u32,                 // new
}

pub struct ActivityDayStats {
    pub date: String,
    pub distinct_problems: u32,
    pub completed_submits: u32,
    pub accepted_submits: u32,
    /// The owner's completed Run and Submit rows finished on this UTC date.
    pub attempts: u32,                        // new
}

pub struct DashboardSubmission {
    // ...existing fields unchanged...
    /// The persisted measured mood (1–5), or null when none was measured.
    pub familiar_mood: Option<u8>,            // new
    /// True when the submission has a stored public `ghost` run event.
    pub ghost_found: bool,                    // new
}
```

`DashboardSubmission` is shared by `active_submissions` and `recent_judged_submissions`. Both get the new fields; for active rows `familiar_mood` is always null (the database CHECK requires `status = 'completed'`) and `ghost_found` is normally false. The requirement only reads them on judged rows; emitting them on active rows keeps one type and is still additive.

SQL changes in `DASHBOARD_SQL` (all inside the existing single statement, Requirement 19.1):

```sql
recent_judged AS (
    SELECT s.id, ..., s.familiar_mood,
           EXISTS (SELECT 1 FROM run_events e
                   WHERE e.submission_id = s.id AND e.type = 'ghost') AS ghost_found,
           ...
    FROM submissions s ...
    WHERE s.user_id = $1 AND s.mode = 'submit' AND s.status = 'completed'
    ...
),
active AS ( ... same two columns ... ),
activity_stats AS (
    SELECT ..., count(*) AS attempts           -- owned_completed is already user- and status-scoped
    FROM owned_completed ...
)
-- in the final jsonb_build_object:
'solved', (SELECT jsonb_build_object(..., 'published_total',
              (SELECT count(*) FROM problems WHERE publication_state = 'published'))
           FROM solved),
```

- Ownership: `recent_judged` and `active` already filter `s.user_id = $1` before the `EXISTS`, which looks up `run_events` by the PK prefix `(submission_id, ...)`, so the lookup is indexed and limited to the owner's 5 + ≤ 100 rows (Requirement 19.7). `run_events.payload` is never read, so no ghost input reaches the response.
- `attempts` counts every completed row (Run and Submit, including custom ghost runs), matching "all completed Runs and Submits that day" in the data map.
- `RawDashboard` deserialisation types get the same fields with `#[serde(default)]` where a missing value has a safe meaning (`ghost_found: false`, `familiar_mood: None`), and the mapper copies them. `familiar_mood` is validated to 1..=5 in the mapper; anything else is a decode error (the database CHECK already enforces it).
- Serialisation: the new fields are always emitted (`published_total` and `attempts` as numbers, `familiar_mood` as number or `null`, `ghost_found` as boolean). Old clients ignore unknown keys; the web parser already reads by key.

### Server: `GET /api/problems` addition

`crates/server/src/catalogue/dto.rs`:

```rust
pub struct ProblemListResponse {
    pub problems: Vec<ProblemSummary>,
    /// Count of all published problems, independent of filters and of LIST_CAP.
    pub total_published: u64,                 // new
}
```

`crates/server/src/catalogue/read.rs` adds:

```rust
pub async fn count_published(pool: &PgPool) -> Result<u64, sqlx::Error> {
    let (n,): (i64,) = sqlx::query_as(
        "SELECT count(*) FROM problems WHERE publication_state = 'published'")
        .fetch_one(pool).await?;
    u64::try_from(n).map_err(|e| sqlx::Error::Decode(Box::new(e)))
}
```

`handlers::list_problems` calls it after `list_problems` and fills the field. This is a second, cheap, public query; it reads no user data, so it needs no ownership filter. A failure maps to the existing catalogue error path.

### Web parsers

`web/src/lib/dashboard/types.ts`:

```ts
export interface SolvedSummary { total: number; byDifficulty: Record<Difficulty, number>; publishedTotal: number | null }
export interface ActivityDayStats { date: string; distinctProblems: number; completedSubmits: number; acceptedSubmits: number; attempts: number | null }
export type DashboardSubmission = Omit<RecentSubmission, 'problem'> & {
  problemSlug: string; problem: ProblemSummary | null;
  familiarMood: Mood | null;   // 1..5, else ContractError
  ghostFound: boolean | null;  // null when the field is absent
};
```

- Each new field uses `readOptionalInt` / an optional boolean reader: absent or `null` → `null`; present → range-checked. `published_total` must be `≥ solved.total`; `attempts` must be `≥ completed_submits` and `≥ distinct_problems`; out-of-range values throw `ContractError` (Requirement 19.8).
- `web/src/lib/catalogue/types.ts` reads `total_published` the same way (absent → `null`, present → integer `≥ problems.length` is not required, because filters reduce the list; it must be `≥ 0`).

### Web view state

```ts
// Grimoire page state
let catalogue = $state.raw<{ kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; list: CatalogueList }>({ kind: 'loading' });
let dashboard = $state.raw<DashboardView | null>(null);   // optional side data
let filters = $state<FilterState>({ ...DEFAULT_FILTERS });
let collapsed = $state(new SvelteSet<string>());          // manual collapses
let topicsExpanded = $state(false);

// Ledger state
let range = $state<HeatmapRangeMonths>(6);
let focusIndex = $state<number | null>(null);
let tooltipIndex = $state<number | null>(null);
```

Local storage holds only the Seen_Result_Marker (a submission UUID). No filter state is persisted.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Reflection on redundancy: the prework listed about 25 candidate properties. These merged:

- 1.1, 1.2, 1.3 and 19.6, 19.8 merge into Property 1 (parser round trip and null handling) and Property 2 (view models render only input values).
- 7.1 and 7.4–7.6 are one truth table (Property 3).
- 9.4, 9.5, 9.6 and 9.7 are one reaction property (Property 4).
- 10.4 and 17.9 are the same picker (Property 6).
- 15.2, 15.4 and 15.8 are one grouping/count property (Property 8).
- 17.3 and 17.4 merge into Property 10.
- 12.3 and 12.11 are already covered by the existing heatmap tests; they are not restated.

### Property 1: Dashboard and catalogue parsers accept legacy and extended bodies

*For any* valid dashboard body or catalogue list body, with any subset of the new fields (`published_total`, `attempts`, `familiar_mood`, `ghost_found`, `total_published`) removed, set to `null`, or set to a valid value, the parser succeeds, every pre-existing field parses to the same value as before, and each new field parses to `null` when absent or `null` and to its value when present. *For any* body where a new field is out of range (mood outside 1–5, negative counts, `published_total < solved.total`, `attempts < completed_submits`, wrong JSON type), the parser throws `ContractError`.

**Validates: Requirements 1.3, 1.6, 19.6, 19.8**

### Property 2: Dashboard view models show only response values

*For any* parsed `DashboardView` and UTC `today`, the stats strip model, hero model and Familiar model contain only numbers and strings that are fields of the view or values derived by the documented functions: spells solved equals `solved.total`; the "/ N" part appears iff `publishedTotal !== null`; reviews due equals `reviewSummary?.dueCount ?? 0`; the Familiar speech contains the verdict label and the problem title (or `problemSlug` when `problem` is null) of `recentJudgedSubmissions[0]`; the mood name is present iff `familiarMood !== null`; and the mood image is `moods/familiar-{n}-*` iff `familiarMood === n`, else the neutral orange body.

**Validates: Requirements 1.1, 1.3, 9.1, 9.2, 9.3, 9.9, 11.3, 11.8**

### Property 3: Decorative loops run only when visible, on-screen and motion is allowed

*For any* combination of `reducedMotion`, `documentHidden` and `onScreen`, `loopsRunning` is true iff motion is not reduced, the document is visible and the stage is on screen, and `reactionAllowed` is false whenever motion is reduced. *For any* sequence of input changes, the controller's `running` value equals `loopsRunning` of the latest inputs (resume after re-entry included).

**Validates: Requirements 7.1, 7.4, 7.5, 7.6**

### Property 4: The Familiar reacts exactly once per genuinely new result

*For any* sequence of page loads, each with a Latest_Result id or none, starting from an empty marker store, the number of reactions equals the number of loads whose id is non-null and differs from the stored marker that existed before that load, excluding the first load that sees any id. No load with an unchanged id or no id reacts, the first-ever id never reacts, and after each load the stored marker equals the newest non-null id seen so far.

**Validates: Requirements 9.4, 9.5, 9.6, 9.7**

### Property 5: Active days count only the trailing 12 UTC months

*For any* list of distinct activity dates and UTC `today`, `summariseActivity(stats, today).activeDays12Months` equals the number of dates `d` with `subtractUtcMonths(today, 12) < d ≤ today` and `distinctProblems > 0`.

**Validates: Requirements 11.4**

### Property 6: Random unsolved always picks an eligible problem and can reach every one

*For any* list of catalogue problems and any `rng` value in `[0, 1)`, `pickRandomUnsolved` returns `null` iff no problem has status `attempted` or `unattempted`; otherwise it returns a problem from that pool. *For any* non-empty pool of size `k` and every index `i < k`, the value `rng = i / k` returns the `i`-th pool element, so the choice is uniform for a uniform `rng`.

**Validates: Requirements 10.4, 10.5, 17.9, 17.10**

### Property 7: Difficulty breakdown widths are proportional and never imply completion

*For any* difficulty counts with total `t = easy + medium + hard`, when `t > 0` the three segment percentages are `count / t × 100` and sum to 100 (within 1e-9); when `t = 0` all percentages are 0 and the empty-track state is chosen. The percentages never depend on `published_total`.

**Validates: Requirements 11.5, 11.6, 11.7**

### Property 8: Grimoire grouping preserves every problem and its counts

*For any* list of catalogue problems with default filters, `buildCatalogueView` places every problem in exactly one school group, the groups appear in first-seen API order, each school's `total` equals the number of its problems and `solved` equals the number with status `solved`, `masteredCount` equals the number of solved problems overall, and each topic count equals the number of problems tagged with that concept.

**Validates: Requirements 1.2, 15.2, 15.4, 15.8**

### Property 9: Unsolved-first sort is a stable permutation

*For any* list of rows, `sortUnsolvedFirst` returns a permutation of its input in which every non-solved row precedes every solved row, and rows with the same solved-ness keep their input order.

**Validates: Requirements 15.7**

### Property 10: Filters, chips and clear-all agree

*For any* problem list and filter state, a problem is in the result iff it matches every non-default part (search case-insensitively in title, track name or a concept name; difficulty; status; school; every selected topic); `matchCount` equals the number of results; the number of chips equals the number of non-default parts plus one per extra selected topic; removing any chip resets only that part and leaves the others unchanged; and `clearAll` returns the default state, whose result equals the full list.

**Validates: Requirements 17.2, 17.3, 17.4, 17.5, 18.2**

### Property 11: Search expands every school that holds a match

*For any* problem list, filter state with non-empty trimmed search, and manual collapse set, every school group with at least one matching row is in the expanded set.

**Validates: Requirements 17.6**

### Property 12: The concept query parameter selects only known concepts

*For any* filter state, set of known concept slugs and parameter string, `applyConceptParam` adds the parameter to `topics` iff it is in the known set, and otherwise returns the state unchanged.

**Validates: Requirements 17.7, 17.8**

### Property 13: Ledger tooltips and labels state exactly the day's counts

*For any* activity day, `tooltipLines(day)` contains the date, `distinctProblems` and `acceptedSubmits` with correct singular/plural nouns, contains an attempts line iff `attempts !== null` (with that number), and contains no other number; the cell's `ariaLabel` contains the same numbers. `activeDayList` contains exactly the active, in-range, non-future days of the view.

**Validates: Requirements 12.7, 12.9, 3.7**

### Property 14: Ledger keyboard navigation stays on selectable days

*For any* grid length (a multiple of 7), selectable mask and current selectable index, `nextCell` returns a selectable index; ArrowUp/ArrowDown change the index by −1/+1 and ArrowLeft/ArrowRight by −7/+7 when that target is selectable, and otherwise return the current index; Home and End return the first and last selectable index.

**Validates: Requirements 12.8, 4.2**

### Property 15: Month labels sit over the week that holds the 1st

*For any* `today` and range in {3, 6, 12}, every month label's column is the week whose seven days include day 1 of that month, except the optional first partial label, which sits on column 0.

**Validates: Requirements 12.4**

## Error Handling

| Situation | Behaviour | Requirement |
|---|---|---|
| `GET /api/dashboard` returns 401 or session signed out | Existing signed-out panel and sign-in link | 14.2 |
| Dashboard network, 5xx or `ContractError` | One themed error panel inside the page's box: unlit candle, "The ledger would not open tonight." plus the error class in plain text, "Try again" re-runs `refresh()` | 1.6, 14.3, 14.7 |
| Catalogue request fails on the Grimoire | Themed error in the list area with "Try again"; sidebar and toolbar render disabled skeletons | 18.4 |
| Catalogue parse fails | Same as request failure; no partial rows | 1.6 |
| Dashboard side-request fails on the Grimoire | Streak nudge omitted, "Continue" disabled with reason; catalogue unaffected | 18.5 |
| "Random unsolved" fetch fails on the Dashboard | Inline `role="status"` text next to the button; no navigation | 10.5 |
| `localStorage` unavailable or throws (private mode, quota) | Marker store returns null and ignores writes; no reaction plays; page unaffected | 9.4 |
| No stable user id in the session | Marker store is skipped; no reaction | 9.4 |
| A scene image fails | That layer is hidden; placeholder `#0d1214` and other layers remain; text unaffected | 8.4 |
| A mood still fails | `onerror` falls back to the neutral orange still; text label unchanged | 9.3 |
| `IntersectionObserver` missing | `onScreen = true`; visibility and reduced-motion gates still apply | 7.4 |
| Server: `familiar_mood` outside 1–5 in a row | Decode error → existing 503 dashboard error (the database CHECK prevents it) | 19.3 |
| Server: `count_published` fails | Existing catalogue error response; the list is not returned without the count | 19.5 |

All error text is plain text; no response text is rendered as HTML (`{@html}` is not used on either page).

## Testing Strategy

### Tools

- Vitest with happy-dom and `@testing-library/svelte` (existing setup in `web/vite.config.js`).
- Property tests in TypeScript need a library. `fast-check` (MIT) is not in `web/package.json` today. The design adds it as a dev dependency in the first slice that needs it, with a THIRD-PARTY-NOTICES entry if the repository lists dev tools there (open question). Each property runs at least 100 iterations (`fc.assert(..., { numRuns: 100 })`).
- Rust: `proptest` is already used by `counterspell-server` (see `crates/server/proptest-regressions/`). Rust properties are not needed for this spec; the server changes are tested by unit and `pg_` tests.
- Accessibility: `@axe-core/playwright` and Playwright are already dev dependencies, and `web/e2e/a11y.spec.js` already runs axe on the dashboard. This spec extends that file with the Grimoire and the new dashboard states. Playwright E2E is in scope since 16 Nov.
- Tag format for every property test: `// Feature: dashboard-grimoire-v3, Property {n}: {property text}`. One test per property.

### Unit and component tests (vitest)

| Module | Tests |
|---|---|
| `dashboard/types.ts` | Property 1 (dashboard half); examples for each new field present, absent, null and out of range |
| `catalogue/types.ts` | Property 1 (catalogue half); 201-row body rejected |
| `dashboard/summary.ts` | Property 5, Property 7; existing tests kept and updated for the new `today` argument (call-site change, not an assertion change) |
| `dashboard/heatmap.ts` | Property 13, Property 15; all existing tests kept; `attempts` examples |
| `dashboard/ledger-nav.ts` | Property 14; Home/End examples |
| `familiar/seen-result.ts` | Property 4; storage throwing; key format |
| `familiar/dashboard-familiar.ts` | Property 2 (Familiar part); sleeping example |
| `motion/motion.svelte.ts` | Property 3; a component test that toggles a mocked `matchMedia`, `document.hidden` + `visibilitychange`, and a fake `IntersectionObserver` and asserts `data-motion` |
| `catalogue/random-unsolved.ts` | Property 6 |
| `grimoire/catalogue-view.ts` | Property 8, Property 9 |
| `grimoire/filters.ts` | Property 10, Property 11, Property 12 |
| `scene/layers.ts` | Layer table equals the ANIMATION-NOTES literals (hand-copied expected values); only `sky` is eager; every layer has width/height |
| `SceneStage.svelte` | Renders 11 layers + bats in z-order; all `alt=""` + `aria-hidden`; no `<video>`; reduced-motion class applied; image `error` hides only that layer |
| `CandleStatusIcon.svelte` | Names for the four states; tooltip opens on focus |
| `DashboardScreen.svelte` | Each phase; skeleton boxes present while loading; error + retry calls `load` again; empty activity, empty submissions, no featured problem; concept chip `href`; ghost marker; active row has no verdict; no reaction under reduced motion; reaction class added once for a new id and not for a seen id |
| `CandleLedger.svelte` | Roving tabindex; arrow keys move focus; tooltip text on focus; Escape closes; default range by `matchMedia(min-width: 768px)`; alt list contents |
| `GrimoireScreen.svelte` | Loading skeleton rows; error + retry; no published spells; no matches + "Clear filters"; chips appear and remove; count in a polite live region; `/` focuses search but not while typing in an input; `?concept=` applied and unknown ignored; Continue and Random disabled with reasons when anonymous |
| Source checks | A test that scans `web/src/lib/{dashboard,grimoire,scene,catalogue}` and the two routes for: raw hex colours other than `#0d1214` and `rgb(190 208 245)`; `.webm`/`.mp4`/`<video`; `gsap` imports; `font-wordmark`; mockup strings ("18 / 200", "The Calm Gaps", "6 days", "41 nights") outside test files (Requirements 1.5, 2.1, 3.1, 5.9, 22.3) |
| CSS checks | A test that reads the scene and page `<style>` blocks (or extracted CSS files) and asserts keyframes touch only `transform`, `opacity`, `visibility` and the moon's `filter`; fog durations ≥ 12 s; wraith 8 s and 6–10 px; bob 5 s and ≤ 4 px; lantern 6 s and ≤ 2°; candle glow 4 s; `will-change` only on animated selectors (Requirement 6) |
| Contrast | A pure `contrastRatio(hexA, hexB)` helper and a table test over the token pairs in "Contrast tokens" (Requirement 3.2) |
| Favicon | `app.html` contains the four links and the `.ico` fallback; the manifest lists 128/256/512 PNGs with `image/png`; the files exist under `web/static/art/scene/` |

### Rust tests

| Test | Kind | What it checks |
|---|---|---|
| `dashboard::query` mapper unit tests | unit (`cargo test`) | Raw JSON with and without the new keys maps to the response; `familiar_mood = 6` is a decode error; serialised response has the four new keys and every old key unchanged |
| `catalogue::dto` serialisation | unit | `ProblemListResponse` JSON has `problems` and `total_published` |
| `pg_dashboard_query.rs` additions | `pg_`, `#[ignore = "needs DATABASE_URL"]` | `published_total` counts only published problems; `attempts` counts Run + Submit completed rows per UTC day and excludes unfinished rows; `familiar_mood` is read from the row; `ghost_found` true only with a `ghost` event row |
| `pg_dashboard_privacy.rs` additions | `pg_` | Two learners: user B's runs, moods and ghost events never change user A's `attempts`, `familiar_mood` or `ghost_found`; the response body contains no `code`, no `ghost_input` and no run-event payload |
| `pg_catalogue_api.rs` additions | `pg_` | `total_published` equals the published count with and without filters, and when more than `LIST_CAP` problems are published (seed 201) |

If an existing Rust or web test compares the whole response body for equality, it is updated in the same task with a `test-change:` marker citing the requirement ID in `docs/requirements.md` that the additive field serves (`DSH-1` for the dashboard, `PRB-1` for the catalogue), per the test-integrity rule.

Gates per task: `cd web && npm run check && npm run build && npm run test` for web changes; `cargo fmt --all -- --check`, `CARGO_BUILD_JOBS=4 cargo clippy --workspace --all-targets --all-features --locked -- -D warnings` and `cargo test --workspace --all-features --locked` for Rust changes, plus the `pg_` tests against the local throwaway Postgres.

### End-to-end and visual check

- Extend `web/e2e/dashboard.spec.js` and add `web/e2e/grimoire.spec.js` against the local dev stack: no horizontal scroll at 390, 1024 and 1440 (`document.documentElement.scrollWidth <= innerWidth`); keyboard tab order through hero, strip, ledger, submissions; ledger arrow keys; Grimoire `/` and chips; `emulateMedia({ reducedMotion: 'reduce' })` shows the still scene (no running animations via `document.getAnimations()` filtered to `.scene`, except none).
- Extend `web/e2e/a11y.spec.js` with axe runs on both pages in loading, ready, empty and error states.
- Final task (Opus): screenshots of both pages at 1440 × 900, 1024 × 768 and 390 × 844, plus a reduced-motion capture of each at 1440 × 900, saved under `docs/design-refs/dashboard-grimoire-v3/evidence/`. Compare with the three reference images and list every intentional difference: Geist titles; "Tonight's ritual" and the problem title on two lines; real data; no row descriptions; no "NEW" badge; no "due tomorrow"; no raven; neutral difficulty colours; one near bat.

## Delivery sizing

The window runs from 2 Dec 2026 to 5 Dec 2026 00:00 SAST, about two and a half working days. Each slice below is one TDD task for claude-haiku-5.5 (one failing test, minimum code, refactor, gate), and both pages keep working after each slice. This is a rough list for `tasks.md`, not the task list itself.

| # | Slice | Size | Depends on |
|---|---|---|---|
| S1 | Server: `published_total` in SQL, types, mapper; unit + `pg_` tests | S | – |
| S2 | Server: `activity_stats.attempts`; unit + `pg_` tests | S | – |
| S3 | Server: `familiar_mood` and `ghost_found` on submission rows; unit + `pg_` + privacy tests | M | – |
| S4 | Server: `total_published` + `count_published`; unit + `pg_` tests | S | – |
| S5 | Web: dashboard parser accepts the four new fields (Property 1) | S | – |
| S6 | Web: typed catalogue client and parser; Grimoire page switches to it (no visual change) | S | – |
| S7 | Web: add `fast-check`; `summariseActivity(today)` (Property 5) | S | – |
| S8 | Favicon and manifest | XS | – |
| S9 | Motion controller (Property 3) | S | – |
| S10 | `layers.ts` + `SceneStage.svelte` static (no animation), lazy loading, error hiding | M | S9 |
| S11 | Scene keyframes, durations, reduced-motion block, `data-motion` pause | M | S10 |
| S12 | `seen-result.ts` + `dashboard-familiar.ts` (Properties 2, 4) | S | S5 |
| S13 | `DashboardFamiliar.svelte` (stills, bob, one reaction, bubble, sleeping) | M | S9, S12 |
| S14 | `DashboardHero.svelte` with scene, wraith, Familiar, buttons; `random-unsolved.ts` (Property 6) | M | S6, S11, S13 |
| S15 | `StatsStrip.svelte` (Property 7) | S | S5, S7 |
| S16 | `heatmap.ts` extensions + `ledger-nav.ts` (Properties 13, 14, 15) | M | S5 |
| S17 | `CandleLedger.svelte` (grid, tooltip, roving tabindex, alt list, range default) | M | S16 |
| S18 | `RecentSubmissions`, concept chips, `ExtraChallenges` | M | S5 |
| S19 | `DashboardScreen` recomposition, skeletons, states, responsive CSS, lantern prop | M | S14, S15, S17, S18 |
| S20 | `catalogue-view.ts` + `filters.ts` (Properties 8–12) | M | S6 |
| S21 | `CandleStatusIcon.svelte` | S | – |
| S22 | `GrimoireHeaderBand` with scene + wraith-green | S | S11 |
| S23 | `GrimoireSidebar` + streak nudge | S | S20 |
| S24 | `GrimoireToolbar`, `FilterChips`, `/` shortcut, Continue/Random | M | S20 |
| S25 | `GrimoireList` rows and school headers; `GrimoireScreen` composition, states, responsive CSS | M | S21–S24 |
| S26 | Source and CSS guard tests (no hex, no video, no GSAP, durations, mockup strings) and contrast table | S | S19, S25 |
| S27 | E2E and axe additions | M | S19, S25 |
| S28 | Final visual verification (Opus) | M | all |

### Flagged as too big or risky for the window

1. **Two full scenes with all 6 bats and 11 layers on two pages (S10, S11, S22).** Risk: payload and jank. Each page downloads about 1.8 MB of scene WebP at the 1920 variants, even though the art zone is only 540–744 px wide; there are no smaller variants. *Suggested cut:* ship one near bat and one distant bat (already the default here). If S11 slips, ship the scene static (still composition for everyone) and add animation after 5 Dec. An optional slice can add 960-wide resizes of the large layers (resizing is allowed under the official-art rule), which would roughly halve the payload; it is not needed for correctness.
2. **Candle ledger keyboard grid and tooltip (S16, S17).** It is the most interaction-heavy part and has to pass axe. *Suggested cut:* keep the roving-tabindex grid and the text alternative list (both needed for accessibility); if time runs out, drop touch-tap tooltips in favour of the alternative list, which already carries the same facts.
3. **Responsive polish at three widths for both pages (in S19, S25).** *Suggested cut:* guarantee no horizontal scroll and 44 px targets at 390; accept less-refined spacing at 768–1023.
4. **E2E and the final visual check (S27, S28)** need the local dev stack and seeded data. *Suggested cut:* if the stack is unavailable, run the axe checks only and record the screenshots as a blocker in `docs/kiro-log/dashboard-grimoire-v3-blockers.md`.
5. **S3 (`ghost_found`).** It touches `run_events` from the dashboard statement. Low risk because of the PK index, but if a grant or index surprise appears, ship `familiar_mood` alone and leave `ghost_found` absent (the UI already treats absent as "no marker").

Must-ship core if the window shrinks: S1–S7, S9–S10 (static scene), S12–S15, S17 (without touch), S18–S21, S24–S25, S26. The animated scene (S11), lantern prop, streak nudge and E2E are the first to defer.

## Open questions found during design

1. **`.config.kiro` is missing** from `.kiro/specs/dashboard-grimoire-v3/`. This run was told not to touch it, so it was not created. The spec tooling expects `{"specId": "d88c0f8f-52d6-4e0c-954a-51886ddd9d17", "workflowType": "requirements-first", "specType": "feature"}`.
2. **`fast-check` dev dependency.** TypeScript property tests need it (MIT). *Default:* add it in S7 as a dev dependency and a THIRD-PARTY-NOTICES line if dev tools are listed there.
3. **Bat flap uses `visibility` keyframes** (from ANIMATION-NOTES), which is outside "transform and opacity only". *Default:* keep the notes' method; switch to stepped `opacity` if Brighton prefers.
4. **Anonymous Grimoire status filter and "Random unsolved".** Anonymous rows have `status: null`. *Default:* disable the status filter and "Random unsolved" for anonymous visitors with a "Sign in" description.
5. **Session user id for the marker key.** The design assumes `GET /api/me` exposes a stable id on `session.user`. *Default:* if not, use no marker and play no reaction, rather than keying by email or handle.
6. **Page title wording.** The reference shows "Tonight's ritual: The Calm Gaps" as one title. *Default:* "Tonight's ritual" as the 32/40 page title and the real problem title as the 28/36 featured title on its own line.
7. **Page-wide bottom fog** in both references is outside the stage. *Default:* not built; it would be a fourth loop group on the dashboard.
