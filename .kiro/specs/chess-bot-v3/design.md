# Design Document

Spec: `chess-bot-v3` (Skull Sentinel plays with its hands).

## Overview

This design adds two decorative layers to the break-room chess pages and one timing seam to the bot route:

1. **Pupils** inside `SkullSentinel.svelte`: a small SVG clipped to the two eye sockets of the existing raster, so the skull can look down at the board and follow pieces.
2. **Sentinel_Hands**, a new board-level overlay, `SentinelHands.svelte`: two skeletal hands that grip the top rail and, for bot moves, carry the bot's piece from square to square.
3. **A carry seam in the bot route**: a bot move still goes through `chess.js` first, but the board's position update is moved from "immediately, with cm-chessboard's 300 ms slide" to "at the Place_Reveal, with no slide". Everything between those two instants is driven by a pure, geometry-free plan.

Every motion decision is a pure function of the `chess.js` move object, the board orientation and the elapsed time. The Svelte components only measure the board, run a frame clock and draw what the pure functions return. That keeps almost all of the work testable with Vitest and `fast-check`, without a browser.

**Authoritative inputs, in priority order:** `docs/design-refs/chess-bot-v3/BRIEF.md`, this spec's `requirements.md`, `refs/motion-spec-v2.md`, `refs/concept-brief-v2.md`, then the images `refs/storyboard.png`, `refs/idle-hero.png` and `refs/frames/story-1.png` to `story-6.png`.

### What was read before designing (2 Dec 2026)

| Source | Finding that shapes the design |
|---|---|
| `web/src/lib/break/chess/SkullSentinel.svelte` | One `<img>` raster in `.skull-track`. `--gaze` drives `translateX` with a 640 ms `cubic-bezier(0.16, 1, 0.3, 1)` transition, so a head that follows a target already lags behind anything that moves instantly. Pupils that update every frame will lead the head without extra work. |
| `SkullSentinel.test.js` | Asserts `container.querySelector('svg')` is `null`. That assertion changes in the pupils task with a `test-change: BRK-2` marker (Requirement 3.6). |
| `web/src/routes/break/bot/+page.svelte` | Bot move path: `applyUci` → `reactToMove` → `showLastMove` → `setPosition(fen, true)` → `refreshStatus()`. `refreshStatus()` can end the game and open the result dialog, so it must move to the Place_Reveal (Requirement 16.6). `reactToMove` starts a 900 ms head reaction; for bot moves it moves to the Place_Reveal too, so the nod or strike lands with the piece. |
| `web/src/routes/break/puzzle/+page.svelte` | Renders `<SkullSentinel />` only while `puzzleState.status === 'playing'`; orientation is the solver's side. Only the idle grip is needed there (Requirement 19.1). |
| `theme.js` | `borderType: 'frame'`, `animationDuration: 300`, sprite `/break/pieces-steel-night.svg` with symbols `wp` … `bk` and a 40 × 40 view box. |
| cm-chessboard 8.15.8 source (`src/view/ChessboardView.js`, read from the main checkout's `node_modules` because this worktree has none installed) | For `borderType: 'frame'`, `borderSize = width / 25` and `squareWidth = (width − 2·borderSize) / 8`, so the rail is 0.32 × Square_Size, which matches the motion spec's "about 0.35 sq". The frame's inner edge is the `rect.border-inner`. Pieces are drawn as `<use href="#wp">` against a sprite that cm-chessboard caches in the document, so the overlay can draw the same symbol with the same `<use>` element. `setPiece(square, piece, animated)` and `setPosition(fen, animated)` exist and queue behind running animations. |
| Spec 1 (`../Counterspell/.kiro/specs/dashboard-grimoire-v3/`, read-only) | Design §"Shared: motion controller" defines `motion-core.ts` (`loopsRunning(i)`, `reactionAllowed(i)`, `MotionInputs`) as task **T15** and `motion.svelte.ts` (`createMotion(element)` returning `running` and `reducedMotion`, `IntersectionObserver` default `onScreen = true`, `data-motion="on|off"` on the root) as task **T16**. Its testing strategy uses `fast-check`, added by its task **T11** after Brighton approves the dev dependency (its **H02 (a)**). None of these is in this worktree (`web/src/lib/motion/` does not exist, `fast-check` is not in `web/package.json`). |
| `refs/idle-hero.png`, `refs/storyboard.png` | The hands sit close to the jaw, roughly ±1 square from the board centre, fingers hooked on the rail. The carrying hand holds the piece from the right side, fingers over the crown, and the piece stays fully readable. |

### Design decisions

| # | Decision | Why |
|---|---|---|
| D1 | Plans are **geometry-free**: squares and milliseconds only. Pixels are computed per frame from the current board rect. | A resize or orientation change mid-carry needs no re-plan (Requirement 4.6). The planner tests need no DOM. |
| D2 | One pure function `frameAt(plan, t, orientation)` returns hand poses and piece positions in **board units** (1 unit = 1 square, origin at the top-left of the Playable_Rect). The overlay multiplies by Square_Size. | Every visual claim (arc height, airborne count, hand width, pupils) becomes a testable property. |
| D3 | The bot route changes position on the board only through four hooks the plan emits: `hide`, `clear`, `place`, `reveal`. Each is one cm-chessboard call. | No second move pipeline (Requirement 5.11); cm-chessboard and `chess.js` are untouched (Requirement 14.5). |
| D4 | A bot move is presented in one of three modes chosen by a pure resolver: `carry` (animated), `snap` (reduced motion or `reactionAllowed` false) or `slide` (hands unavailable: today's `setPosition(fen, true)`). | The hands can be switched off, fail to load, or be disabled in production builds without changing game behaviour (Requirements 11, 12.6, 16.2, open question 5). |
| D5 | The frame clock uses `requestAnimationFrame` and writes `transform` and `opacity` inline styles. No GSAP, no WAAPI keyframes for the carry. | A frame-driven pure function is the simplest thing to test and to cancel. WAAPI would duplicate the timeline in two places. `svelte/motion` springs do not give exact phase boundaries. |
| D6 | The carried piece is drawn with `<svg viewBox="0 0 40 40"><use href="#wp"></svg>`, the same symbol cm-chessboard already put in the document. | Identical look in the hand and on the board, and no flying-piece art (Requirements 5.10, 15.7). |
| D7 | Pure modules are plain `.js` with JSDoc types, matching the existing `web/src/lib/break/chess/` files (`theme.js`, checked by `svelte-check` through `jsconfig.json`). The runes modules use the `.svelte.js` suffix. | Matches local conventions. The spec-1 modules are `.ts`; JS can import them. |
| D8 | Production builds keep the hands **off** until the painted Hand_Asset_Set lands. Development builds use placeholder copies of the concept sprites. | Requirements open question 5 default. Production keeps today's slide plus the new pupils and idle pose. |

## Architecture

### Component tree

```mermaid
flowchart TD
  subgraph BotRoute["routes/break/bot/+page.svelte"]
    SW[".skull-wrap<br/>SkullSentinel state gaze look motion"]
    BS[".board-shell (position: relative)"]
    BS --> BE["div.break-board role=img<br/>cm-chessboard svg"]
    BS --> SH["SentinelHands<br/>boardEl orientation frame snap pose mode"]
    RD["result dialog<br/>SkullSentinel large (no hands)"]
  end
  subgraph PuzzleRoute["routes/break/puzzle/+page.svelte"]
    PSW["SkullSentinel (idle)"]
    PBS[".board-shell"] --> PBE["div board"]
    PBS --> PSH["SentinelHands (idle only, frame = null)"]
  end
  subgraph Pure["web/src/lib/break/chess/sentinel/ (pure .js)"]
    G["geometry.js<br/>squareCell squarePoint hoverPoint gripAnchors handBox"]
    P["carry-plan.js<br/>planCarry capturedSquare castleRook pieceSymbol"]
    F["carry-frame.js<br/>phaseAt frameAt airborneAt lookAt headGazeAt"]
    R["present-mode.js<br/>resolvePresentation snapSteps"]
    E["eyes.js<br/>lookFromMove pupilOffset"]
    A["hand-assets.js<br/>HAND_ASSETS HANDS_MODE"]
  end
  subgraph Runes["runes modules (.svelte.js)"]
    CR["carry-runner.svelte.js<br/>createCarryRunner"]
    BG["board-geometry.svelte.js<br/>createBoardGeometry"]
    MA["motion.js (re-export)<br/>spec-1 T15/T16 or motion-adapter.svelte.js"]
  end
  SH --> G
  SH --> BG
  SH --> A
  CR --> F
  BotRoute --> P
  BotRoute --> R
  BotRoute --> CR
  BotRoute --> E
  SW --> E
  SW --> MA
  SH --> MA
```

Files live in a new folder `web/src/lib/break/chess/sentinel/` so that the existing `web/src/lib/break/chess/` files stay as they are. `SkullSentinel.svelte` stays where it is because both routes import it from that path.

### A bot move, end to end

```mermaid
sequenceDiagram
  autonumber
  participant E as engine (Stockfish / minimax / random)
  participant R as bot route
  participant C as chess.js game
  participant M as present-mode.js
  participant K as carry runner
  participant B as cm-chessboard
  participant H as SentinelHands
  participant S as SkullSentinel
  E-->>R: uci
  R->>C: game.move(...) (applyUci)
  C-->>R: move {from,to,piece,color,captured,promotion,flags}
  R->>M: resolvePresentation(inputs, move)
  alt mode = carry
    R->>R: carrying = true, status "The bot is moving."
    R->>K: play(planCarry(move, small), hooks)
    loop every animation frame
      K->>K: frame = frameAt(plan, t, orientation)
      K-->>H: frame (hands, pieces)
      K-->>S: look, headGaze
      K->>B: due hooks: hide(from) / clear(captured) / place(king)
    end
    K->>B: reveal: setPosition(game.fen(), false)
    K->>R: onReveal: showLastMove, reactToMove, refreshStatus, "Your move."
    K-->>H: Return phase, then frame = null (idle grip)
  else mode = snap
    R->>B: clear(captured) then setPosition(game.fen(), false)
    R->>H: snapPose {hand, square} for 400 ms, then null
    R->>R: showLastMove, reactToMove, refreshStatus
  else mode = slide (hands off)
    R->>B: setPosition(game.fen(), true) (today's path)
  end
```

The user's own moves keep today's path exactly: `game.move` with `promotion: 'q'`, `showLastMove`, `reactToMove`, `setPosition(fen, true)`, `scheduleBotMove()`. The only addition is a short-lived `look` focus on the destination square for the pupils (Requirement 9.2).

### Svelte 5 runes usage

| Place | Rune | What |
|---|---|---|
| `SkullSentinel.svelte` | `$props` | `state`, `gaze`, `large` (existing) plus `look` (`{x, y} \| null`) and `motion` (`'on' \| 'off'`). |
| | `$derived` | `clamped`, `src` (existing), `pupils = pupilOffsets(look ?? restLook(clamped))`. |
| `SentinelHands.svelte` | `$props` | `boardEl`, `orientation` (`'white' \| 'black'`), `frame` (`CarryFrame \| null`), `snap` (`{hand, square} \| null`), `pose` (`'idle' \| 'check' \| 'victorious' \| 'defeated' \| 'draw'`), `art` (`HandArt`), `motion` (`'on' \| 'off'`), `onhanderror`. |
| | `$derived` | `geometry` from the board-geometry helper; `small = geometry.sq < 40`; `restHands = restPose(geometry, pose, small)`; `drawn = frame ? toPixels(frame, geometry, small) : snapOrRest(...)`. |
| `board-geometry.svelte.js` | `$state.raw` + `$effect` | `createBoardGeometry(() => boardEl)` stores the measured `{rect, sq, rail}` and wires one `ResizeObserver` (guarded when undefined in happy-dom) plus `orientationchange`. Each `$effect` returns its cleanup. |
| `carry-runner.svelte.js` | `$state.raw` | `createCarryRunner({ now, requestFrame, cancelFrame })` exposes `frame`, `active`, and methods `play`, `finishNow`, `cancel`. The clock functions are injected so tests drive time by hand. |
| Bot route | `$state` | `carrying`, `snapPose`, `userFocus`, `handsAvailable`. |
| | `$derived` | `orientation`, `skullLook = carry.frame?.look ?? userFocus`, `headGaze = carry.frame ? carry.frame.headGaze : skullGaze`, `handPose` from `skullState`. |
| | `$effect` | Only one new effect: when `motion.running` turns false while `carry.active`, call `carry.finishNow()` (Requirement 12.5). It reads external state and writes no Svelte state itself; the hooks it triggers are the same ones the clock would run. |

No stores, no context, no `$effect` that copies state into state. Following the skill, `frame` uses `$state.raw` because it is replaced each frame, never mutated.

## Components and Interfaces

### Spec-1 shared modules and the ordering dependency

This spec reuses one spec-1 module family and nothing else.

| Spec-1 module | Spec-1 task | Used here | How |
|---|---|---|---|
| `web/src/lib/motion/motion-core.ts`: `loopsRunning`, `reactionAllowed`, `MotionInputs` | T15 | Yes | Gate for loops (sway, twitch, pupil drift) and for the carry as a reaction. |
| `web/src/lib/motion/motion.svelte.ts`: `createMotion(element)` → `{ running, reducedMotion }` | T16 | Yes | One controller per chess page, created in the route, passed down as `motion={running ? 'on' : 'off'}` and `reducedMotion`. |
| `SceneStage`, `layers.ts` | T17–T22 | No | The chess pages have no painted scene. |
| Page type scale and focus classes | T01 | No | The mascot adds no text. Status text already exists and keeps its classes. |
| `fast-check` dev dependency | T11 (approval H02 (a)) | Yes, as a test tool | See "Ordering" below. |
| Loop cap ("one Scene_Stage plus at most three other loop groups") | spec-1 design D12 | Adopted as a rule | The chess pages run at most three loop groups (see "Motion budget"). |

**Single import seam.** Every chess file imports motion only from `web/src/lib/break/chess/sentinel/motion.js`. That file is one line:

```js
// Replace with: export * from '#lib/motion/motion-core'; export { createMotion } from '#lib/motion/motion.svelte';
// once dashboard-grimoire-v3 T15 and T16 are merged into main (Requirement 12.2).
export { loopsRunning, reactionAllowed, createMotion } from './motion-adapter.svelte.js';
```

**Ordering.**
- If spec 1 T15 and T16 are in `main` when this spec starts, the first motion task makes `motion.js` re-export them and the adapter is never written.
- If they are not (the expected case, since spec 1 comes first but this spec must not wait for it), the adapter `web/src/lib/break/chess/sentinel/motion-adapter.svelte.js` implements the same names and signatures as spec-1 design §"Shared: motion controller": `loopsRunning({reducedMotion, documentHidden, onScreen})`, `reactionAllowed({reducedMotion})`, `createMotion(element)` with `matchMedia('(prefers-reduced-motion: reduce)')` plus `change`, `document.hidden` plus `visibilitychange`, one `IntersectionObserver` (threshold 0) with `onScreen = true` when it is undefined. Its header comment names spec 1 T15/T16 as its replacement (Requirement 12.3).
- A follow-up task, run only after spec 1 merges, switches `motion.js` to the spec-1 import, deletes the adapter and its test, and keeps the chess tests green. The adapter's test is deleted with the module it covers, in the same change, with a `test-change: BRK-2` marker, because the code it tests is removed in favour of the spec-1 module that has its own tests.
- `fast-check`: if it is already in `web/package.json` (spec 1 T11 merged), use it. If not, the first property-test task adds `fast-check` as a dev dependency only, pinned to the same major as spec 1 plans. It is MIT licensed and never imported by runtime code. This is the same approval spec 1 asks for in H02 (a); if Brighton refuses it there, the properties below run as table-driven example loops instead (see open question N3).

### Pure module: `geometry.js`

```js
/** @typedef {'white' | 'black'} Orientation */
/** @typedef {{ left: number, top: number, width: number, height: number }} Rect */
/** @typedef {{ rect: Rect, sq: number, rail: number }} Geometry */

/** Square name → on-screen cell. 'white': a8 is (0,0); 'black': h1 is (0,0). */
export function squareCell(square, orientation) // → { col, row } (integers 0–7)

/** Centre of a square in CSS pixels, motion-spec-v2 mapping. */
export function squarePoint(square, rect, orientation) // → { x, y }

/** Square centre in board units (col + 0.5, row + 0.5). */
export function squareUnits(square, orientation) // → { u, v }

/** Hand hover point beside a piece, in board units; mirrored at the right edge. */
export function hoverUnits(square, orientation, handWidthUnits) // → { u, v, mirrored }

/** Rail grip anchors in board units (v < 0 is above the squares). */
export function gripAnchors(railUnits) // → { left: {u, v}, right: {u, v} }

/** Hand width in units for a pose and board size (Requirement 13.1–13.2). */
export function handWidthUnits(pose, small) // rest 1.0, carry 0.9, × 0.85 when small

/** Measures the Playable_Rect from the mounted board, relative to `container`. */
export function measurePlayable(boardEl, container) // → Geometry | null
```

- `squareCell` follows the motion spec literally: `fileIndex = file − 'a'`, `rankIndex = 1…8`; white: `col = fileIndex`, `row = 8 − rankIndex`; black: `col = 7 − fileIndex`, `row = rankIndex − 1`. Any other input (not `a`–`h` plus `1`–`8`) throws `RangeError`; the move object from `chess.js` always gives valid squares, so the throw only guards programming errors.
- `hoverUnits`: `u = col + 0.5 + 0.25`, `v = row + 0.5 − 0.05`. If `u + handWidth / 2 > 8` it mirrors to `u = col + 0.5 − 0.25` (Requirement 4.8).
- `gripAnchors`: `v = −rail / 2` (mid-rail, where the fingertips hook the inner lip) and `u = 4 ∓ GRIP_OFFSET`. `GRIP_OFFSET` is one exported constant. Its default is **1.6** (motion spec). The reference images show about 1.0 with the much larger concept skull; the final visual check may tune it within 1.0–1.6 so the wrists tuck under the jaw (Requirement 2.8). See open question N1.
- `measurePlayable` prefers the bounding rect of `svg.cm-chessboard rect.border-inner`. If that element is missing, it computes the inset from the svg's own rect as `width / 25` (the cm-chessboard formula for `borderType: 'frame'`). It returns `null` when the board is not mounted or the width is 0 (Requirement 4.7). This one function touches the DOM; it is tested with a stub element whose `getBoundingClientRect` returns literals.

### Pure module: `carry-plan.js`

```js
/** @typedef {'left' | 'right'} Hand */
/** @typedef {'eyes' | 'reach' | 'grasp_lift' | 'carry' | 'place' | 'hold' | 'return' | 'pluck' | 'carry_off' | 'grip'} PhaseName */
/** @typedef {{ kind: 'grip' } | { kind: 'hover', square: string } | { kind: 'offboard', square: string }} Anchor */
/** @typedef {{ hand: Hand, phase: PhaseName, start: number, end: number, from: Anchor, to: Anchor, pose: Pose }} Segment */
/** @typedef {{ symbol: string, start: number, end: number, fromSquare: string, to: Anchor | { kind: 'square', square: string },
 *             lift: number, fadeFrom?: number, swap?: { at: number, duration: number, symbol: string } }} PieceTrack */
/** @typedef {{ at: number, type: 'hide' | 'clear' | 'place' | 'reveal', square?: string, symbol?: string }} Hook */
/** @typedef {{ kind: MoveKind, total: number, movingHand: Hand, segments: Segment[], pieces: PieceTrack[], hooks: Hook[],
 *             gazeTargets: Array<{ at: number, square: string }> }} CarryPlan */

export const TIMINGS // frozen table below
export function pieceSymbol(color, type)          // 'b','q' → 'bq'
export function capturedSquare(move)              // to, or to-file + from-rank when flags include 'e'; null if no capture
export function castleRook(color, flags)          // { from: 'h1', to: 'f1' } … or null
export function moveKind(move)                    // 'quiet' | 'capture' | 'en_passant' | 'castle' | 'promotion' | 'promotion_capture'
export function chooseHand(move, orientation)     // Requirement 5.6
export function planCarry(move, { orientation, small }) // → CarryPlan
```

`planCarry` reads only `from`, `to`, `piece`, `color`, `captured`, `promotion` and `flags` (Requirement 1.1). Its input is validated: a missing field, or a `flags` value with a letter outside `n b e c p k q`, throws `TypeError`, so a bad caller fails loudly in tests instead of animating something wrong.

**Timing table (`TIMINGS`, milliseconds).** Values are the midpoints of the requirement ranges, rounded.

| Phase | Quiet | Rule |
|---|---|---|
| `eyes` | 0–420 | pupils to the origin square, hands still |
| `reach` | 420–780 | moving hand grip → hover(from) |
| `grasp_lift` | 780–1090 | `hide(from)` at 780; piece rises to `lift × sq` |
| `carry` | 1090–1610 | arc from origin to destination |
| `place` | 1610–1900 | `reveal` at 1610 + 0.8 × 290 = **1842** |
| `return` | 1900–2300 | hover(to) → grip; pupils hold the destination until 2300 (400 ms), then rest |

Quiet total: **2300 ms** (Requirement 5.2: 2.0–2.5 s). Lift: 0.30 × sq desktop, 0.20 × sq on a Small_Board. Arc: `0.22 × sq` desktop, `0.16 × sq` small (within 0.18–0.28 on desktop, Requirement 5.5).

**Capture (desktop, two-handed).** Moving hand as quiet. Off-hand: `reach` 420–780 to hover(captured), `pluck` 780–1090 with `clear(captured)` at 780 and the captured piece airborne, `carry_off` 1090–1390 to the nearest side (on-screen `col ≤ 3` → left frame edge, else right), fading over those 300 ms, `return` 1390–1790. The square is cleared at 780, well before the reveal at 1842 (Requirement 6.2). Total 2300 ms.

**Capture on a Small_Board.** The pluck runs first, then the moving hand starts once the plucked piece has faded, so at most one piece is airborne (Requirement 13.3): `eyes` 0–420, off-hand `reach` 420–780, `pluck` 780–1090, `carry_off` 1090–1390, off-hand `return` 1390–1790; moving hand `reach` 1390–1750, `grasp_lift` 1750–2060, `carry` 2060–2580, `place` 2580–2870 (reveal 2812), `return` 2870–3270. Total 3270 ms.

**En passant.** Same as capture, with `capturedSquare = to[0] + from[1]` (Requirement 6.3).

**Castling (every board size).** King cycle `eyes` … `place` as quiet (0–1900) with a `place` hook at 1842 that sets the king on its square (`board.setPiece(kingTo, 'wk')`), then `hold` 1900–2200 (the delayed return), rook `reach` 2200–2500 from hover(kingTo) to hover(rookFrom), `grasp_lift` 2500–2750 with `hide(rookFrom)` at 2500 and lift 0.15 × sq, `carry` 2750–3150 with arc 0.10 × sq (lower than the king's, Requirement 7.2), `place` 3150–3400 with `reveal` at 3350, `return` 3400–3800. Total **3800 ms = 1.65 ×** the quiet move (Requirement 7.3: 1.6–2.0). The king lands before the rook lifts, so one piece is in the air at a time on every board (Requirement 7.4). The moving hand does both carries; the off-hand stays on the rail.

**Promotion.** Quiet timings; the carried `PieceTrack` gets `swap: { at: 1610, duration: 180, symbol: pieceSymbol(color, promotion) }`, so the cross-fade runs 1610–1790 and finishes before the reveal at 1842 (Requirement 8.2). A promoting capture combines the capture plan with the swap (Requirement 8.4).

**Hand choice (Requirement 5.6, literal).** `chooseHand` returns `'right'` unless the origin is on the left half on screen (`col ≤ 3`) **and** the right hand's hover box would leave the Playable_Rect. With the right-side hover offset of +0.25 sq, that box only leaves the rect at the right edge, so in practice the right hand always moves and `hoverUnits` mirrors at column 7. The function is isolated so the rule can change in one place; see open question N2.

### Pure module: `carry-frame.js`

```js
/** @typedef {{ u: number, v: number, pose: Pose, widthUnits: number, angle: number }} HandFrame */
/** @typedef {{ symbol: string, u: number, v: number, opacity: number, swapSymbol?: string, swapOpacity?: number }} PieceFrame */
/** @typedef {{ t: number, hands: { left: HandFrame, right: HandFrame }, pieces: PieceFrame[],
 *             look: { x: number, y: number }, headGaze: number, phase: { left: PhaseName, right: PhaseName } }} CarryFrame */

export function phaseAt(plan, t)              // → { left: PhaseName, right: PhaseName } ('grip' outside segments)
export function frameAt(plan, t, orientation, small) // → CarryFrame
export function airborneAt(plan, t)           // → number of PieceTracks with start ≤ t < end
export function arcPoint(a, b, s, arc)        // linear a→b minus sin(π·s)·arc in v; s clamped to [0, 1]
export function lookAt(plan, t, orientation)  // pupils: target at t + PUPIL_LEAD_MS (200)
export function headGazeAt(plan, t, orientation) // head: origin file until carry starts, destination after
export function wristAngle(hand, jaw)         // degrees, clamped to ±35, so the wrist points toward the jaw
export function dueHooks(plan, fromT, toT)    // hooks with fromT < at ≤ toT, in plan order
```

- Easing per phase follows the motion spec: `reach` uses `cubic-bezier(0.2, 0.9, 0.25, 1.15)`, `return` and gaze use `cubic-bezier(0.16, 1, 0.3, 1)`, `carry` uses smoothstep, `grasp_lift` ease-out cubic, `place` a slight ease-in. A small exported `cubicBezier(x1, y1, x2, y2)` solver (Newton iterations, about 25 lines) evaluates them; it is tested against hand-computed points (for example `ease(0) = 0`, `ease(1) = 1`, smoothstep(0.5) = 0.5).
- `t < 0` returns the rest frame. `t ≥ plan.total` returns the rest frame with `phase` `grip` on both hands. The function never returns `NaN` (property 4).
- `look` uses board units: `x = clamp((u − 4) / 4, −1, 1)`, `y = clamp(0.55 + 0.45 × v / 8, 0, 1)`. The 200 ms lookahead makes the pupils lead the head; the head's own 640 ms CSS transition adds the rest of the lag (Requirement 3.4: 180–250 ms lead).

### Pure module: `present-mode.js`

```js
/** @typedef {{ reducedMotion: boolean, reactionAllowed: boolean, handsAvailable: boolean,
 *             spriteReady: boolean, boardMeasured: boolean, reviewing: boolean }} PresentInputs */
/** @typedef {{ type: 'clear', square: string } | { type: 'reveal' } | { type: 'hand_at', hand: Hand, square: string, ms: 400 } | { type: 'hand_grip' }} SnapStep */

export function resolvePresentation(inputs, move, plan) // → { mode: 'carry', plan } | { mode: 'snap', steps: SnapStep[] } | { mode: 'slide' } | { mode: 'review' }
```

Rules, first match wins:
1. `reviewing` → `review`: no board change; the live position shows when the user returns to live (Requirement 1.6, today's behaviour).
2. `reducedMotion` or not `reactionAllowed` → `snap`: `[clear(captured)?, reveal, hand_at(movingHand, to, 400), hand_grip]`. Castling and promotion use the same shape: one `reveal` (the official position already holds the rook and the promoted piece) (Requirements 11.2–11.4, 12.6).
3. not `handsAvailable` or not `boardMeasured` → `slide`: today's `setPosition(fen, true)` path.
4. not `spriteReady` → `snap` without `hand_at` (Requirement 16.3).
5. otherwise `carry`.

`hand_at` is shown only when hands are available; under rule 2 with hands off, the step list drops `hand_at`/`hand_grip`.

### Pure module: `eyes.js`

```js
export const SOCKETS // { left: { cx: 135, cy: 252, rx: 23, ry: 26 }, right: { cx: 306, cy: 267, rx: 25, ry: 30 } } on the 512 × 512 raster
export const REST_LOOK_Y // 0.7
export function restLook(gaze)                 // { x: gaze × 0.35, y: 0.7 }
export function lookFromSquare(square, orientation) // { x: (col + 0.5 − 4) / 4, y: 0.55 + 0.45 × (row + 0.5) / 8 }
export function gazeYFromMove(move, orientation)    // same y; null when no move (the new `gazeY`, Requirement 3.3)
export function pupilOffsets(look)             // { left: {cx, cy}, right: {cx, cy}, r } in raster pixels
```

`pupilOffsets` places each pupil at `socket.c + (x × 0.5 × rx, (y − 0.5) × 2 × 0.5 × ry)` with radius `0.42 × min(rx, ry)`. With `|x|, |y − 0.5| × 2 ≤ 1`, the pupil disc stays inside the socket ellipse (0.5 + 0.42 < 1 on each axis), so the clip path never has to cut the pupil and bone is never painted (Requirement 3.1, property 10).

### Pure module: `hand-assets.js`

```js
export const HAND_POSES // ['grip', 'reach', 'pinch', 'release']
export const HANDS_MODE // 'production' | 'placeholder' | 'off'
export function handArt(mode)  // → { [hand]: { [pose]: { src, srcset, width, height, anchor: { x, y } } } } | null
export function poseForPhase(phase) // grip→grip, eyes→grip, reach→reach, grasp_lift/carry/pluck/carry_off→pinch, place→release, hold→release, return→reach
```

`HANDS_MODE` is `import.meta.env.DEV ? 'placeholder' : 'off'` until the production files exist; the asset task that lands them sets it to `'production'` (decision D8). Each pose has an `anchor`: the pixel in the image that sits on the target point (grip: the fingertip hook; pinch: the point between thumb and fingers where the piece crown sits; reach and release: the same pinch point). `SentinelHands` positions the image so that `anchor` lands on the target, scaled to the hand width.

### Runes module: `carry-runner.svelte.js`

```js
export function createCarryRunner({ now = () => performance.now(), requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame } = {})
// → { readonly frame: CarryFrame | null, readonly active: boolean,
//     play(plan, { orientation, small, hooks, onReveal, onDone }): void,
//     finishNow(): void, cancel(): void }
```

- `play` records `t0 = now()`, then each frame computes `t`, runs `dueHooks(plan, lastT, t)` in order, sets `frame = frameAt(...)`, and stops at `t ≥ plan.total` with `frame = null`, `active = false`, `onDone()`.
- `orientation` and `small` are read through getters each frame, so a flip or resize mid-carry redraws correctly (decision D1).
- `finishNow()` runs every remaining hook in order (so the board ends on the official position), then clears the frame. Used for tab hidden or off-screen (Requirement 12.5), entering history review (Requirement 1.7) and a game end detected elsewhere.
- `cancel()` stops the clock and runs no hooks. Used on restart and unmount, where the caller resets the board itself (Requirements 1.5, 16.7, 16.8).
- Calling `play` while active first calls `finishNow()` on the old plan. This cannot normally happen because input is locked, but it keeps the "each hook exactly once" property true.

### Runes module: `board-geometry.svelte.js`

`createBoardGeometry(getBoardEl, getContainer)` returns `{ readonly value: Geometry | null }`. It measures once after mount, again from one `ResizeObserver` on the board element, on `orientationchange`, and when the caller calls `remeasure()` after a board flip (the route calls it in `setBoardOrientation`'s promise). If `ResizeObserver` is undefined it measures on `resize` instead.

### Component: `SkullSentinel.svelte` (changed)

```svelte
let { state = 'idle', gaze = 0, large = false, look = null, motion = 'on' } = $props();
```

- Markup: the existing `.skull-track` and `<img>` stay. A sibling `<svg class="skull-pupils" viewBox="0 0 512 512" aria-hidden="true" focusable="false">` sits inside `.skull-track`, absolutely positioned over the image, with a `<clipPath>` of the two socket ellipses and two `<circle>` pupils (fill `var(--ecto-bright)`, a smaller catchlight). The svg uses `mix-blend-mode: screen` so it only brightens the baked green glow.
- Root gets `data-motion={motion}`. CSS: `[data-motion='off'] * { animation-play-state: paused }`.
- Idle and watching: the 12 s `skull-patrol` is replaced by `skull-sway`, 9 s ease-in-out, `translateX(±3%)` and `rotateY(±4deg)` with a constant `rotateX(-16deg)` (Requirements 2.3, 2.4). `thinking` keeps `skull-scan` with the pitch changed to −16 to −18 deg. `move`, `capture`, `check`, `victorious`, `defeated`, `draw` keep their keyframes (Requirement 10).
- Pupil movement: the pupils' `transform` follows `pupilOffsets(look ?? restLook(gaze))`. In idle with motion on, a slow 11 s drift (`translateX` of ±0.15 × rx) is the third loop group; it pauses with the others.
- Colours: two local custom properties, `--ecto-bright: #39ff14` and `--ecto-soft: #7CFC00`, defined once in the component's `<style>`. These are the only raw hex values, and both are named in the requirements (Requirement 3.7).
- The `large` variant renders pupils too, but the result dialog never mounts hands (Requirement 10.7).
- The existing `@media (prefers-reduced-motion: reduce)` block already removes every animation and transition on descendants, which includes the pupils.

### Component: `SentinelHands.svelte` (new)

```svelte
let { boardEl, orientation, frame = null, snap = null, pose = 'idle', art, motion = 'on', onhanderror = () => {} } = $props();
```

- Root: `<div class="sentinel-hands" aria-hidden="true" data-motion={motion}>` with `position: absolute; inset: calc(-1 * var(--hands-reach-up)) 0 0 0; pointer-events: none; overflow-x: clip; overflow-y: visible; z-index: 1`. It is a sibling of the board element inside `.board-shell` (which becomes `position: relative`). `overflow-x: clip` keeps a hand or a plucked piece near the side frame from creating horizontal scroll (Requirement 13.5).
- Contents: two `<img>` hands (`alt=""`, `draggable="false"`, intrinsic `width` and `height`, `decoding="async"`, `onerror` → `onhanderror(hand)` and hide that hand) and, while `frame` has pieces, one `<svg viewBox="0 0 40 40" width height><use href="#wp"/></svg>` per airborne piece (two `<use>` layers during a promotion swap). There is no focusable element and no text (Requirement 14).
- Positioning: each element's style is `transform: translate3d(xpx, ypx, 0) rotate(angle) scale(s)` and `opacity`, computed from the frame and the measured geometry. Nothing else is animated (Requirement 17.5).
- Pose mapping when `frame` is null: `idle`/`watching`/`thinking`/`move`/`capture` → both `grip` at their anchors; `check` → a single 480 ms CSS keyframe `hand-flinch` that moves each hand 10 px outward along the rail and back (Requirement 10.2); `victorious` → both `release` at the anchors, moved 0.3 sq outward; `defeated` → `grip` moved 3 px down; `draw` → `grip` (Requirements 10.3–10.5).
- Idle twitch: one finger joint cannot be animated on a raster, so the twitch is a 2° `rotate` of the whole grip image around its fingertip anchor, 3.5 s period with 2.5 s of it still, offset between hands (Requirement 2.6: at most once every 3 s). It is the second loop group.
- When `geometry` is null (board not mounted, zero width), it renders nothing (Requirement 4.7).
- When `art` is null (`HANDS_MODE = 'off'`), the route does not mount it at all.
- Reduced motion CSS: `@media (prefers-reduced-motion: reduce) { .sentinel-hands, .sentinel-hands * { animation: none !important; transition: none !important; } }` (Requirement 11.7).

### Bot route changes (`web/src/routes/break/bot/+page.svelte`)

Only these hook points change; the engine, rules and history code stay as they are.

1. Add `const motion = createMotion(() => boardColumnEl)`; `const carry = createCarryRunner()`; state `carrying`, `snapPose`, `userFocus`, `handsAvailable = handArt(HANDS_MODE) != null`.
2. New function `presentBotMove(move)` called from `botMove()` (after `applyUci`) and from `playRandomFallback()` (after `game.move(pick)`), replacing their `reactToMove` / `showLastMove` / `setPosition` / `refreshStatus` lines. It calls `resolvePresentation` and runs the chosen mode. The `fallbackNote` assignments stay where they are (Requirement 16.4).
3. Hooks passed to `carry.play`: `hide` and `clear` → `board.setPiece(square, null, false)`; `place` → `board.setPiece(square, symbol, false)`; `reveal` → `board.setPosition(game.fen(), false)`. `onReveal` → `showLastMove(board, move.from, move.to)`, `reactToMove(move)`, `refreshStatus()`, `carrying = false`, and `status = 'Your move.'` if still playing (Requirements 1.3, 5.8, 9.5). Note: `reactToMove` reads `game.isCheck()`, which is still correct at the reveal because the game already holds the bot's move.
4. `enableMoveInput` callback: add `if (carrying) return false;` before the existing checks (Requirement 9.4). The user's move path is otherwise unchanged; it sets `userFocus = lookFromSquare(move.to, orientation)` and clears it after 1200 ms with a generation-guarded timer.
5. `startGame()` and `onDestroy`: call `carry.cancel()`, clear `snapPose` and `userFocus` timers, set `carrying = false` (Requirements 1.5, 16.7, 16.8).
6. `reviewMove()`: call `carry.finishNow()` before setting the review position (Requirement 1.7).
7. New `$effect`: `if (carry.active && !motion.running) carry.finishNow();` (Requirement 12.5).
8. Layout CSS: `.board-shell { position: relative }`, `.skull-wrap { position: relative; z-index: 2; margin-bottom: calc(-1 * var(--skull-overlap, 1.1rem)) }` so the jaw sits just above the rail and covers the wrist smoke (Requirements 2.3, 2.8). The 9 rem / 7 rem slot sizes stay (Requirement 13.6). The final visual check tunes `--skull-overlap`.
9. `SentinelHands` renders only inside `{#if (playing || outcome) && handsArt}` and only after the board has mounted (Requirement 16.1).

### Puzzle route changes

Wrap the board in `.board-shell { position: relative }`, render `<SentinelHands boardEl={boardEl} orientation={...} frame={null} pose="idle" art={handsArt} />` under the same `puzzleState?.status === 'playing'` condition as the skull, and pass `motion` to `<SkullSentinel>`. The opponent's automatic replies keep cm-chessboard's slide (Requirement 19.1). Nothing renders when the daily puzzle fails to load (Requirement 16.5), because both components sit behind the existing condition.

## Data Models

All data is client-side and derived from `chess.js`. No API, table or network request is added.

### Inputs

| Name | Shape | Source |
|---|---|---|
| `Move` | `{ from, to, piece: 'p'\|'n'\|'b'\|'r'\|'q'\|'k', color: 'w'\|'b', captured?, promotion?, flags: string }` | `game.move(...)` return value (chess.js 1.4.0). |
| `Orientation` | `'white' \| 'black'` | `userColor === 'b' ? 'black' : 'white'` while playing; `selectedColor` before a game. Puzzle: the solver's side. |
| `Geometry` | `{ rect: {left, top, width, height}, sq, rail }` in CSS px relative to `.board-shell` | `measurePlayable`. |
| `MotionState` | `{ running, reducedMotion }` | `createMotion` (spec 1 T16 or the adapter). |

### Derived

| Name | Shape | Notes |
|---|---|---|
| `CarryPlan` | see `carry-plan.js` | Pure, geometry-free, built once per bot move. |
| `CarryFrame` | see `carry-frame.js` | Board units, rebuilt each animation frame. |
| `SnapStep[]` | see `present-mode.js` | Reduced-motion path. |
| `Look` | `{ x ∈ [−1, 1], y ∈ [0, 1] }` | Pupils. `y = 0.7` at rest. |

### Motion budget

| Group | Where | Runs when |
|---|---|---|
| 1. Head loop (`skull-sway`, or `skull-scan` while thinking) | `SkullSentinel` | `data-motion="on"` and not reduced motion |
| 2. Finger twitch | `SentinelHands` | same |
| 3. Pupil drift (idle only) | `SkullSentinel` | same |

At most three loop groups on a chess page, matching the spec-1 cap. The carry, the check flinch and the head reactions are one-shot reactions, not loops; they are gated by `reactionAllowed`.

## Correctness Properties


*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

**Generators used by several properties.** `fc.legalMove()` is a small test helper (in `web/src/lib/break/chess/sentinel/test-arbitraries.js`) that plays 0–60 random legal plies with `chess.js` from the start position, or from one of a few hand-written FENs that make rare moves reachable (castling both sides for both colours, en passant for both colours, promotion with and without capture), then picks one legal move and returns `{ before: fen, move }`. Every generated move is therefore a real `chess.js` move object, never a hand-built one. `fc.orientation()` is `'white' | 'black'`. `fc.boardWidth()` is an integer from 200 to 1200 CSS px.

### Property 1: Square mapping is an orientation-aware bijection onto cell centres

*For any* square, Playable_Rect and orientation, `squarePoint` lies inside the rect at the centre of exactly one of the 64 cells; the 64 squares map to 64 distinct points; the `black` point equals the `white` point rotated 180° about the rect centre; and the grip anchors are identical for both orientations. Scaling the rect by a factor scales every point's offset from the rect origin by the same factor. The fixed examples `a1`, `e7`, `h8` (white) and `e2` (black) are checked against hand-computed literals in the same test file.

**Validates: Requirements 2.7, 4.2, 4.3, 4.4, 4.6**

### Property 2: The hover box never leaves the board horizontally

*For any* square, orientation and hand width from `handWidthUnits`, the hover point is the cell centre offset by exactly +0.25 or −0.25 units in `u` and −0.05 in `v`, the offset is −0.25 only when +0.25 would push the hand box past the right edge, and the resulting hand box `[u − w/2, u + w/2]` stays within `[0, 8]`.

**Validates: Requirements 4.8**

### Property 3: Hand size follows the square size

*For any* board width and any time `t` in any plan, every hand in `frameAt` has `widthUnits` of 1.0 at rest and at most 0.9 while in `reach`, `grasp_lift`, `carry`, `place`, `pluck` or `carry_off`, and both values are multiplied by 0.85 when the Square_Size is under 40 px.

**Validates: Requirements 13.1, 13.2**

### Property 4: The phase function is total and ordered

*For any* legal move, board size and time `t` (including negative times and times past the end), `phaseAt` returns exactly one phase per hand, `frameAt` returns finite numbers only, each hand's segments are contiguous and non-overlapping in time order, and at `t ≥ plan.total` both hands are in `grip` at their anchors with no airborne piece.

**Validates: Requirements 5.3, 6.4, 16.7**

### Property 5: Board hooks reveal exactly the official position, last

*For any* legal move and board size, the plan has exactly one `reveal` hook; it is the last hook; it falls at 80 % of the final `place` phase; the moving piece's `hide(from)` is at the start of its first `grasp_lift`; every `clear` comes before the `reveal`; every carried PieceTrack ends at the `reveal` time or earlier; and the plan built from the full `chess.js` move equals the plan built from a copy holding only `from`, `to`, `piece`, `color`, `captured`, `promotion` and `flags`.

**Validates: Requirements 1.1, 1.3, 5.4, 5.8, 6.2, 7.6**

### Property 6: The plucked square holds the captured piece

*For any* legal capturing move (flag `c` or `e`), the square returned by `capturedSquare` holds, in the position before the move, a piece of the opposite colour whose type equals `move.captured`; for en passant that square is `to[0] + from[1]` and differs from `to`. *For any* non-capturing move it returns `null` and the plan has no `clear` hook and no off-hand segment.

**Validates: Requirements 5.7, 6.1, 6.3**

### Property 7: A quiet move fits the timing budget

*For any* legal move without capture, castling or promotion, on any board size, the plan total is between 2000 and 2500 ms and every phase length is within ±20 % of its range in Requirement 5.1.

**Validates: Requirements 5.1, 5.2**

### Property 8: Castling is king first, then a lower rook carry

*For any* legal castling move, the rook's `from` and `to` squares equal the table for the colour and flag (`h1`→`f1`, `a1`→`d1`, `h8`→`f8`, `a8`→`d8`) and the position before the move has that colour's rook on the rook's `from` square; the king's `place` hook comes before the rook's `hide`; the rook track's arc and lift are lower than the king's; and the plan total is between 1.6 and 2.0 times the quiet total.

**Validates: Requirements 7.1, 7.2, 7.3, 7.5**

### Property 9: Promotion swaps before it lands

*For any* legal promoting move (with or without capture), the carried track starts as the pawn symbol, its swap targets `pieceSymbol(color, promotion)`, the swap starts at the `place` phase start, lasts 150–200 ms and ends before the `reveal`; and when it also captures, Property 6 and Property 5 still hold for the same plan.

**Validates: Requirements 8.1, 8.2, 8.3, 8.4**

### Property 10: Never two pieces in the air when it matters

*For any* legal move and any time `t`, `airborneAt(plan, t) ≤ 1` when the board is a Small_Board or the move is a castle, and `airborneAt(plan, t) ≤ 2` otherwise.

**Validates: Requirements 7.4, 13.3**

### Property 11: The carry arc starts and ends on the squares

*For any* two cell centres and arc height, `arcPoint` returns exactly the start at `s = 0` and exactly the end at `s = 1`, is never below the straight line between them (in screen terms, its `v` is never greater than the line's `v`), and peaks at `s = 0.5` with a lift equal to the arc height; the arc height used by the planner is within 0.18–0.28 units on a normal board and about 0.16 units on a Small_Board, and the rook's arc is lower.

**Validates: Requirements 5.5, 13.2**

### Property 12: Pupils never paint bone

*For any* look `x ∈ [−1, 1]` and `y ∈ [0, 1]`, each pupil disc from `pupilOffsets` lies entirely inside its socket ellipse: every point `(px, py)` of the disc satisfies `((px − cx) / rx)² + ((py − cy) / ry)² ≤ 1` (tested on the disc's centre plus 16 points around its rim).

**Validates: Requirements 3.1**

### Property 13: Eyes look where the pieces are

*For any* square and orientation, `lookFromSquare(square).x` equals `7 / 8` times the existing route value `skullGaze = (onScreenFile − 3.5) / 3.5` for a move to that square (so pupils and head always agree on direction), and its `y` increases strictly with the on-screen row. *For any* plan and any `t` during a carry, `lookAt(plan, t)` equals the look of the carried piece's position at `t + 200 ms`.

**Validates: Requirements 3.3, 3.4, 9.2**

### Property 14: The presentation resolver honours every gate

*For any* inputs and legal move: when `reviewing` is true the mode is `review`; otherwise when `reducedMotion` is true or `reactionAllowed` is false the mode is `snap`, its steps contain no interpolated positions, a capture's `clear` comes before the single `reveal`, and when hands are available there is exactly one `hand_at` step on `move.to` lasting 400 ms followed by `hand_grip`; otherwise when hands are unavailable or the board is not measured the mode is `slide`; otherwise when the sprite is not ready the mode is `snap` without a `hand_at` step; otherwise the mode is `carry`.

**Validates: Requirements 1.6, 11.2, 11.3, 11.4, 11.6, 12.6, 16.3**

### Property 15: The runner applies each hook exactly once, in order

*For any* plan and any increasing schedule of frame times (including large jumps and duplicates), `play` applies every hook exactly once, in plan order, and calls `onReveal` once at the `reveal`; *for any* point at which `finishNow` is called, the hooks applied before plus those applied by `finishNow` are the full hook list in order, with none repeated; and *for any* point at which `cancel` is called, no further hook runs and `frame` becomes `null`.

**Validates: Requirements 1.5, 1.7, 12.5, 16.8**

### Property 16: Resting fingertips stay on the rail

*For any* board width, the grip anchors' fingertip point is above the Playable_Rect's top edge or at most 4 CSS px below it.

**Validates: Requirements 2.5**

### Property 17: The local motion adapter gates like spec 1

*For any* combination and sequence of `reducedMotion`, `documentHidden` and `onScreen`, the adapter's `loopsRunning` is true exactly when motion is not reduced, the document is visible and the element is on screen, and `reactionAllowed` is false whenever motion is reduced. This is spec 1's Property 3, restated so the adapter can be swapped for the spec-1 module without behaviour change.

**Validates: Requirements 12.1, 12.3, 12.4**

## Error Handling

| Situation | Behaviour | Requirement |
|---|---|---|
| Board not mounted, or Playable_Rect width is 0 | `measurePlayable` returns `null`; `SentinelHands` renders nothing; the resolver returns `slide`; the skull still renders | 4.7, 16.1 |
| `rect.border-inner` missing (cm-chessboard markup change) | Fall back to the `width / 25` inset from the svg rect | 4.5 |
| A hand image fails to load | `onerror` hides that hand and calls `onhanderror`; the route sets `handsAvailable = false` for later moves; a carry already running continues with the piece still carried and the reveal at its planned time | 16.2 |
| Piece sprite not in the document | `spriteReady` false → `snap` without a hand | 16.3 |
| Engine throws; minimax or random fallback plays | Same `presentBotMove` path; `fallbackNote` unchanged | 1.4, 16.4 |
| Restart or unmount during a carry | `carry.cancel()`, all timers cleared, `carrying = false`; restart then sets the start position itself | 1.5, 16.7, 16.8 |
| User enters history review during a carry | `carry.finishNow()` applies the remaining hooks (board ends on the live position), then the review position is set | 1.7 |
| Tab hidden or board scrolled off-screen during a carry | The `$effect` sees `motion.running` false and calls `finishNow()` | 12.5 |
| Game ends on the bot's move | `refreshStatus()` runs in `onReveal`, so the result dialog opens after the piece lands | 16.6 |
| Orientation flips or the board resizes mid-carry | No re-plan; the next frame uses the new geometry and orientation | 4.6 |
| `planCarry` gets a malformed move | Throws `TypeError`; the route catches it, logs nothing to the user, and uses `slide` so the game continues | 1.1 |
| `requestAnimationFrame` not called (background tab) | Covered by the `motion.running` effect above | 12.5 |
| `IntersectionObserver` or `ResizeObserver` undefined (happy-dom, old browsers) | `onScreen = true`; geometry re-measures on `resize` | 12.3 |

No error is shown as text on the mascot. Existing status and fallback text stays the only user-facing message.

## Testing Strategy

### Tools and commands

- Vitest with happy-dom and `@testing-library/svelte`, as in the existing `SkullSentinel.test.js`.
- `fast-check` for the properties above (see "Ordering" for how it is added). Each property is one test, at least 100 runs (`{ numRuns: 100 }`), tagged with a comment `// Feature: chess-bot-v3, Property N: <title>`.
- Per task: `cd web && npm run check && npm run build && npm run test` (Requirement 18.4). During red/green a task may first run `npm --prefix web run test -- <file>`.
- Expected values in example tests are hand-derived literals (for example, a 640 px playable rect at (20, 40): `a8` white is (60, 80), `h1` white is (620, 640), `e2` black is (340, 120)).

### Pure-function tests (the bulk)

| File | Example tests | Properties |
|---|---|---|
| `sentinel/geometry.test.js` | `a1`, `e7`, `h8` white and `e2` black literals; hover mirror at column 7; `measurePlayable` with stub elements (with and without `border-inner`, width 0) | 1, 2, 3, 16 |
| `sentinel/carry-plan.test.js` | Timing table literals; `pieceSymbol` for all 12 pieces; `castleRook` four cases; `capturedSquare` for one normal capture and one en passant from fixed FENs; quiet plan for `e7e5` against a literal hook list | 5, 6, 7, 8, 9 |
| `sentinel/carry-frame.test.js` | `cubicBezier` and smoothstep points; frame at 0, 1842 and 2300 ms for `e7e5`; `wristAngle` clamps | 4, 10, 11 |
| `sentinel/present-mode.test.js` | One example per rule | 14 |
| `sentinel/eyes.test.js` | Rest look `y = 0.7`; socket constants equal the motion-spec literals | 12, 13 |
| `sentinel/carry-runner.svelte.test.js` | Fake `now` / `requestFrame`; play to the end; `finishNow` mid-carry; `cancel` mid-carry | 15 |
| `sentinel/motion-adapter.svelte.test.js` (only if the adapter is written) | Fake `matchMedia`, `document.hidden` + `visibilitychange`, fake `IntersectionObserver`; missing observer → on screen | 17 |

### Component tests

- `SkullSentinel.test.js` (extended): the only `svg` is `.skull-pupils` and the raster `img` is still present (`test-change: BRK-2`, Requirement 3.6); pupils move with `look`; `data-motion` reflects the prop; every existing assertion (victory swap, defeated and draw poses, state classes, clamped `--gaze`, `large`, `aria-hidden`, `alt=""`) keeps passing unchanged (Requirement 10.6).
- `sentinel/SentinelHands.test.js`: root has `aria-hidden="true"` and computed `pointer-events: none`; no focusable descendant (`querySelectorAll('a, button, input, [tabindex]')` is empty); images have `alt=""`, `draggable="false"`, `width` and `height`; with `frame = null` both hands use the grip pose; with a frame at 1500 ms for `e7e5` one `<use href="#bp">` exists; with `geometry` null nothing renders; an image `error` event hides that hand and calls `onhanderror`; pose `check` adds the flinch class; pose `victorious` uses `release`.
- `routes/break/bot/page.test.js` (new, or extending the existing `routes/break/page.test.js` pattern): mock `mountThemedBoard` with a fake board that records `setPiece` and `setPosition` calls, mock the engine to return a fixed UCI, and drive the runner with a fake clock. Assert: no `setPosition` before the reveal time and `setPosition(game.fen(), false)` at it; `setPiece(from, null)` at 780 ms; for a capture FEN, `setPiece(capturedSquare, null)` before the reveal; under a mocked reduced-motion `matchMedia`, `setPosition` is called at once and the hands never get a travel class; user input returns `false` while carrying; status reads "The bot is moving." then "Your move."; restart mid-carry makes no further board calls; the result dialog is not in the DOM before the reveal on a mating move.
- CSS and source checks (`sentinel/source-check.test.js`): the chess files contain no `gsap` import, no `.mp4`, `.webm`, `.gif` or `<video`, no `Creepster`, no raw hex other than `#39ff14` and `#7CFC00`; `SkullSentinel.svelte` and `SentinelHands.svelte` keyframes touch only `transform` and `opacity`; `skull-patrol` is gone and `skull-sway` is 8–10 s with `±3%` and `±4deg`; the twitch period is at least 3 s; the reduced-motion block covers `.sentinel-hands` (Requirements 2.4, 2.6, 11.7, 17).

### Accessibility and reduced motion

- Component tests above cover `aria-hidden`, `pointer-events`, no focusable element, `alt=""` and that the board container keeps `role="img"` and `aria-label="Chessboard"` and the status `output` keeps `aria-live="polite"` (Requirement 14).
- Reduced motion is tested twice: the pure resolver (Property 14) and the route test with a mocked `matchMedia`.
- The existing `web/e2e/a11y.spec.js` pattern is extended in `web/e2e/chess-hands.spec.js` with an axe scan of `/break/bot` during a game, a 390 px and a 1440 px no-horizontal-scroll check (`document.documentElement.scrollWidth <= innerWidth`, Requirement 13.5), and `emulateMedia({ reducedMotion: 'reduce' })` showing no running animations under `.sentinel-hands` (`document.getAnimations()`).

### Why some criteria are not property tests

Visual qualities (2.8 wrist tuck, the overall look against the storyboard, 13.5 at real breakpoints) are checked by the E2E scan and the final visual check. Asset delivery (Requirement 15) is a file-existence and manifest test once the art lands.

### Final Opus visual check

The last task runs a large model (Opus) once, after all other tasks pass, and writes `.kiro/specs/chess-bot-v3/final-evidence.md`. It uses Playwright against the local dev server in development mode (placeholder hands until the production art lands; the evidence must say which art was used).

**Getting rare moves on screen without fabricated data.** Capture, castling and promotion by the bot cannot be forced through the real engine. The check uses a development-only preview route, `web/src/routes/break/bot/hands-preview/+page.svelte`, whose `+page.js` throws a 404 unless `import.meta.env.DEV` is true, and which is excluded from prerendering. It mounts the real themed board, `SkullSentinel` and `SentinelHands`, loads one of a fixed list of hand-written FENs, and on a button press plays one listed legal move through `chess.js` and the same `presentBotMove` code path. The page heading reads "Hand motion preview (development only)", so nothing on it is presented as a real game. This route is a risk item (below); if Brighton rejects it, the check uses real games at the lowest difficulty and records whichever of capture, castling and promotion actually occurred.

| Shot | Desktop 1440 × 900 | Mobile 390 × 844 | Route |
|---|---|---|---|
| Idle grip, user White | ✓ | ✓ | `/break/bot` (game started), `/break/puzzle` |
| Idle grip, user Black (flipped board) | ✓ | ✓ | `/break/bot` |
| Quiet bot move: frames at Eyes_Find, Grasp_Lift, mid-Carry, Place_Reveal, Return | ✓ | ✓ | `/break/bot` or preview |
| Capture: off-hand pluck and capturer mid-arc | ✓ | ✓ (one piece in the air) | preview |
| En passant: pluck from the side square | ✓ | | preview |
| Castling: king placed, rook mid-carry | ✓ | ✓ | preview |
| Promotion: cross-fade frame and placed queen | ✓ | | preview |
| Flipped board carry (user Black, bot White) | ✓ | ✓ | preview |
| Reduced motion: hand static at destination, then grip; no running animations | ✓ | ✓ | `/break/bot` |
| Check flinch, victorious, defeated, draw poses | ✓ | | preview |
| No horizontal scroll at 390 and 1440 | measured | measured | both routes |

For each shot the evidence file records the viewport, route, orientation, FEN, move, timestamp in the sequence, a screenshot path under `.kiro/specs/chess-bot-v3/evidence/`, and a pass or fail note against the storyboard and Requirements 2, 5, 6, 7, 8, 11 and 13. Screenshots are PNG stills; no video is recorded (Requirement 17.4). Tuning the two visual constants (`GRIP_OFFSET`, `--skull-overlap`) is allowed in this task and must be recorded with before and after shots.

### Suggested task slices (for `tasks.md`)

Each slice is one small TDD run with named files and the per-task check command. Sizes: S ≈ under 150 changed lines, M ≈ 150–300.

| Slice | Content | Size | Depends on |
|---|---|---|---|
| C1 | `fast-check` dev dependency (if absent) and `test-arbitraries.js` | S | — |
| C2 | `geometry.js` mapping and hover (Properties 1, 2) | S | C1 |
| C3 | `geometry.js` grips, hand widths, `measurePlayable` (Properties 3, 16) | S | C2 |
| C4 | `carry-plan.js` helpers: `pieceSymbol`, `capturedSquare`, `castleRook`, `moveKind` (Property 6) | S | C1 |
| C5 | `planCarry` quiet + timing table (Properties 5, 7) | M | C4 |
| C6 | `planCarry` capture and en passant, desktop and small (extends 5, 6) | M | C5 |
| C7 | `planCarry` castling and promotion (Properties 8, 9) | M | C6 |
| C8 | `carry-frame.js`: easing, `arcPoint`, `phaseAt`, `airborneAt` (Properties 4, 10, 11) | M | C7, C3 |
| C9 | `carry-frame.js`: `frameAt`, `lookAt`, `headGazeAt`, `wristAngle` (Property 13 second half) | M | C8 |
| C10 | `eyes.js` (Properties 12, 13 first half) | S | C2 |
| C11 | `present-mode.js` (Property 14) | S | C5 |
| C12 | Motion seam: `motion.js`, adapter if needed (Property 17) | S | — |
| C13 | `carry-runner.svelte.js` (Property 15) | M | C9 |
| C14 | `SkullSentinel` pupils, `look`, `data-motion`, `test-change: BRK-2` | M | C10, C12 |
| C15 | `SkullSentinel` sway, pitch, scan pitch, CSS checks | S | C14 |
| C16 | `hand-assets.js`, placeholder copies, `HANDS_MODE` | S | — |
| C17 | `board-geometry.svelte.js` | S | C3 |
| C18 | `SentinelHands` idle, poses, a11y, error hiding | M | C16, C17 |
| C19 | `SentinelHands` frame drawing (hands and `<use>` pieces), twitch, reduced-motion CSS | M | C18, C9 |
| C20 | Bot route: `presentBotMove`, hooks, `onReveal`, input lock, status text | M | C11, C13, C19 |
| C21 | Bot route: restart, unmount, review, `motion.running` effect, user focus | M | C20 |
| C22 | Bot route layout (`--skull-overlap`, z-order) and puzzle route idle grip | S | C19 |
| C23 | Source and CSS checks file | S | C15, C19 |
| C24 | Dev-only preview route (if approved) | M | C20 |
| C25 | E2E `chess-hands.spec.js` | M | C22 |
| H1 | HUMAN: paint the Hand_Asset_Set (below) | — | — |
| C26 | Land production art: files, manifest anchors, `HANDS_MODE = 'production'`, `web/static/art/README.md` provenance | S | H1, C18 |
| C27 | Swap the adapter for spec-1 T15/T16 (only after spec 1 merges) | S | spec 1 |
| C28 | Final Opus visual check and `final-evidence.md` | M | all |

## Assets

### Production Hand_Asset_Set (HUMAN task for Brighton)

| Item | Value |
|---|---|
| Folder | `web/static/art/chess/hands/` |
| Files | `hand-{left,right}-{grip,reach,pinch,release}.webp` and `.png`, plus `…@2x.webp` and `…@2x.png`: 8 poses × 4 files = 32 files |
| Canvas | 160 × 256 px at 1x, 320 × 512 px at 2x, transparent background |
| Hand size | Knuckle span 133 px at 1x (266 px at 2x), centred horizontally; the wrist and smoke fill the top of the canvas |
| Orientation | Wrist and lime smoke at the top (toward the skull's jaw), fingers pointing down toward the board. Left and right are mirror poses, but painted, not flipped, so the light comes from the same side as the skull raster |
| `grip` | Fingers hooked over a rail edge; fingertips touch the bottom edge of the canvas at its horizontal centre (anchor `(80, 254)` at 1x) |
| `reach` | Open, fingers spread, coming down at a slight angle; pinch point between thumb and index at about 35 % across from the thumb side, 80 % down |
| `pinch` | Thumb and two fingers closed around an empty space the size of a piece crown (about 0.45 × 133 px wide); the space's centre is the anchor |
| `release` | Fingers opening upward above the same anchor point |
| Style | Weathered ivory bone, fine cracks, a little moss in the crevices, soft lime rim light, the ends of the radius and ulna and the carpal knuckles visible, running into `#39ff14` / `#7CFC00` wrist smoke. No full arm, no new colours, matched to `web/static/art/creatures/skull-green-eyes.webp` |
| Format | WebP (quality about 85, alpha) with a PNG fallback of the same pixels; each 1x WebP under about 25 KB |
| Delivery note | Add the files and a provenance line to `web/static/art/README.md` (Requirement 15.10). Report the anchor pixel per pose if it differs from the table; slice C26 copies the anchors into `hand-assets.js` |

### Development placeholders

`web/static/art/chess/hands/placeholder/` holds unmodified copies of the concept sprites with a `README.md` that says they are concept-only and never used in production builds: `hand-idle-{left,right}.png` → `grip`, `hand-hover-{left,right}.png` → `reach` and `release`, `hand-tap-{left,right}.png` → `pinch`. They are scaled at runtime to the Requirement 13 widths (Requirement 15.6). `pawn-alpha.png` is not used; carried pieces come from the board sprite.

### Reused assets (no new art)

| Asset | Use |
|---|---|
| `/break/pieces-steel-night.svg` symbols `wp` … `bk` (cached in the document by cm-chessboard) | Carried and plucked pieces, drawn with `<use href="#…">` |
| `web/static/art/creatures/skull-green-eyes.webp`, `skull-blood-eyes.webp` | Unchanged head rasters (Requirement 15.9) |
| SVG in `SkullSentinel.svelte` | Pupils and socket clip path (Requirement 15.8) |

## Risks and items too big for one small task

1. **cm-chessboard queueing (medium).** `setPiece` and `setPosition` queue behind running animations. If a user's 300 ms slide is still queued when `hide(from)` runs at 780 ms, the order is still correct, but if the board is flipped mid-carry the queued turn could delay a hook. Mitigation: the route test asserts call order with a fake board; the final visual check includes a flipped-board carry. If real cm-chessboard misbehaves, fall back to `setPosition(fen with the piece removed, false)` built by a small pure FEN helper.
2. **Placeholder art scale (medium).** The concept hands are small and their anchors are unknown. Until the painted set lands, the carry will look approximate. This is expected and is why production keeps the hands off (D8).
3. **Pupil alignment (medium).** The socket centres come from the 512 × 512 asset; `object-fit: contain` keeps the mapping exact only if the svg uses the same box. The svg shares the image's box and `preserveAspectRatio="xMidYMid meet"`; the final check confirms visually.
4. **Grip offset and skull overlap (low, visual).** `GRIP_OFFSET` (1.6 by the motion spec vs about 1.0 in the images) and `--skull-overlap` are tuned in the final check, not guessed in code.
5. **Dev-only preview route (process).** It is the only reliable way to show bot castling and promotion, but it is a new route. It returns 404 in production builds. Needs Brighton's yes (open question N4).
6. **Too big for one small-model task if not split:** the route integration (C20 + C21), the full plan builder (C5–C7) and the frame function (C8–C9). They are split above; a small model should not attempt any of them as one task.
7. **The thinking hover (Requirement 10.1, MAY)** is not designed in detail and is left out of the slices; both hands stay on the rail while the engine thinks (requirements open question 7 default).

## Open questions for Brighton (new in the design)

Each has a default the run uses unless Brighton overrules it.

- **N1. Grip offset.** The motion spec puts the grips 1.6 squares from the board centre; the approved images show about 1.0 square, close to the jaw. *Default:* start at 1.6 as a constant and let the final visual check tune it within 1.0–1.6 so the wrists tuck under the jaw.
- **N2. Which hand moves.** Requirement 5.6, read literally, makes the right hand carry almost every piece, including pieces on the far left. The motion spec says "the hand on the same side as the origin file". *Default:* follow the requirement (right hand); the rule sits in one function, so switching to "left hand for on-screen files a–d" is a one-line change plus its test if Brighton prefers it.
- **N3. `fast-check`.** Spec 1 asks for the same dev dependency (its H02 (a)). *Default:* add it here as a dev dependency if spec 1 has not yet; if Brighton refuses it, the properties run as table-driven loops over generated `chess.js` positions with a fixed seed.
- **N4. Development-only preview route** `/break/bot/hands-preview` for the visual check. *Default:* build it, 404 in production, clearly labelled; skip it if Brighton says no and record only the move kinds that real games produce.
- **N5. Puzzle orientation source.** The puzzle mounts the board with the solver's side, but nothing re-reads it later. *Default:* derive `orientation` once from `state.game.turn()` at mount, the same value passed to `mountThemedBoard`.
