# Implementation Plan: chess-bot-v3

## Overview

Implements `requirements.md` and `design.md` in this folder (Skull Sentinel plays with its hands). Read both, and `docs/design-refs/chess-bot-v3/BRIEF.md`, before any task. The motion references are `docs/design-refs/chess-bot-v3/refs/motion-spec-v2.md` and `refs/concept-brief-v2.md`.

The spec has 39 tasks: 4 `HUMAN:` tasks for Brighton (T-numbers 1–4) and 35 agent tasks (T01–T35). Every task is `[ ]`. A task is ticked only after its check command passes and its evidence is in the task report.

## Notes

- **Work in this checkout only.** One agent at a time, no worktree, no clone, no scratch copy. Do not run `git add -A`, commit, branch-switch, push, merge or deploy. Brighton says yes before any of those (this overrides `.kiro/steering/spec-lifecycle.md` for this spec).
- **Never read `~/.config/counterspell/vault-pass`.** Never read or write `.env` or key files.
- **Strict TDD.** Write the smallest failing test first. Run it and confirm it fails for the expected reason. Write the minimum code to pass. Refactor while green. Each task lists its test files first.
- **Check commands (web only; this spec has no Rust).** `npm --prefix web run test -- <path>` for one file while working, then `npm --prefix web run check`. Add `npm --prefix web run build` whenever a route, component, CSS file or static asset changes. E2E tasks use `npm --prefix web run e2e -- <file>` against the local dev stack. Test script names come from `web/package.json`.
- **Property tests.** Tag each one `// Feature: chess-bot-v3, Property N: <title>`. Run at least 100 cases through `forAll` from `test-arbitraries.js` (T01). If Brighton does not approve `fast-check` (T02), `forAll` runs a seeded table of cases instead. Never change the property itself to make it pass.
- **Test integrity.** Never delete, skip, `#[ignore]` or weaken a test to pass. The only assertion change in this spec is T19 (the "no svg" check), which carries `test-change: BRK-2` in the same edit. Confirm that `BRK-2` exists in `docs/requirements.md` before editing.
- **Design skills.** Every `.svelte` task applies `.kiro/skills/svelte-core-bestpractices/` and, for UI and visual work, `.kiro/skills/impeccable/SKILL.md` and its `reference/` playbooks (craft-floor, layout, polish). Brighton's 15 Nov decision says the visuals must be polished, within the Steel Night palette, Geist and JetBrains Mono.
- **Palette and motion rules.** Only `#39ff14` and `#7CFC00` are new hex values, and only in the pupils and hand art. Animate only `transform` and `opacity`. No GSAP import, no video files, no Creepster, no new palette colours.
- **Spec-1 modules are not re-implemented here.** Spec 1 (`dashboard-grimoire-v3`, read-only, at `/mnt/c/Users/Brighton/Downloads/Personal Projects/Counterspell/.kiro/specs/dashboard-grimoire-v3/`) owns `fast-check` (its T11) and the motion modules (its T15 `motion-core` and T16 `motion.svelte`). T17 is the local adapter used until those land. T34 swaps it, and only after Brighton confirms the merge.
- **Design corrections (found while writing these tasks).** Use these values, not the ones in the design text:
  - The design gives the example `e2` black as `(340,120)` for the rect `(20,40,640×640)`. The design's own mapping gives `(300,160)`: `col = 7 − 4 = 3`, `row = 2 − 1 = 1`, `sq = 80`. T02 tests `(300,160)`.
  - Property 16 (fingertips on the rail) holds by construction, because the grip is above the rect. T04 still tests it, and says so.
- **Concept placeholders ship in the static build.** T21 copies the concept sprites into `web/static/art/chess/hands/placeholder/`. Vite copies `web/static` into `build/` even when `HANDS_MODE` is `off`. The files are small. Brighton decides in H02(c) whether to keep them there or move them out before deploy.
- **Production art.** Brighton paints the Hand_Asset_Set (task H04). Nothing else in this spec is painted. The pupils and socket masks are SVG. Flying pieces reuse the board's own sprite. No skull art changes.
- **Preview route.** T31 is built only if Brighton approves N4 in H02(b). Without that approval, T31 and the preview shots in T35 are dropped, and T35 records only the move kinds real games produce.
- **Blockers.** When a task cannot finish, write the test name, the failure, what was tried and your assumed next step to `docs/kiro-log/chess-bot-v3-blockers.md`. Then continue with work that does not depend on it. Do not tick it.

---

## Tasks

### Wave 0: Brighton decisions and assets (no agent code)

- [x] 1. **H01 HUMAN: decide the spec-1 ordering gate**
  - Confirm whether spec 1 has merged these tasks into `main`: `dashboard-grimoire-v3` **T15** (`web/src/lib/motion/motion-core.ts`: `loopsRunning`, `reactionAllowed`), **T16** (`web/src/lib/motion/motion.svelte.ts`: `createMotion`) and **T11** (`fast-check`, blocked by its H02(a)).
  - If they are not in `main` (the expected case), the run uses the local adapter in T17 and leaves T34 unchecked. If they are merged, T17 re-exports them and T34 is not needed.
  - Record the answer in `docs/kiro-log/chess-bot-v3-blockers.md`. Do not re-implement any spec-1 module here.
  - _Requirements: 12.2, 12.3_

- [x] 2. **H02 HUMAN: approve three tooling decisions**
  - (a) Approve `fast-check` as a dev dependency only (design open question N3; the same as spec-1 H02(a)). If no, T01's `forAll` runs the seeded table.
  - (b) Approve the dev-only preview route `web/src/routes/break/bot/hands-preview/` (design N4). If no, T31 is dropped.
  - (c) Decide whether the concept-sprite placeholders in `web/static/art/chess/hands/placeholder/` may stay in `web/static` (they ship in the build but are unused in production), or be moved out before deploy.
  - Record each answer in `docs/kiro-log/chess-bot-v3-blockers.md`.
  - _Requirements: 18.1, 18.5, 15.6_

- [x] 3. **H03 HUMAN: confirm the open-question defaults**
  - Answer requirements open questions 1–11 and design N1, N2 and N5. Each has a default that the run uses until Brighton says otherwise. Defaults: N1 grip offset starts at 1.6 and the final check may tune it to 1.0–1.6; N2 the right hand carries by default; N5 orientation is read once at mount; Q1 show the moving hand static for one beat; Q2 reject board input during a carry; Q3 two-handed capture; Q4 four poses; Q5 hands stay off in production until the art lands; Q6 use the adapter until spec 1 merges; Q7 no thinking hover; Q8 keep the result-dialog skull without hands; Q9 defer puzzle replies; Q10 no speed setting; Q11 `test-change` ID is `BRK-2`.
  - Record the answers in `docs/kiro-log/chess-bot-v3-blockers.md`.
  - _Requirements: 11.3, 9.4, 10.7, 15.1, 5.6_

- [x] 4. **H04 HUMAN: paint the production hand art (Hand_Asset_Set)**
  - Paint eight poses: `left` and `right` hands, each in `grip`, `reach`, `pinch` and `release`. Brighton can paint while the run works on code. Production hands ship only after T33.
  - **Files** in `web/static/art/chess/hands/`, named `hand-{left,right}-{grip,reach,pinch,release}`, in four formats each: `.webp`, `.png` (the fallback, same pixels), `@2x.webp` and `@2x.png`. That is 32 files.
  - **Canvas:** transparent. 160 × 256 px at 1x, 320 × 512 px at 2x. The knuckle span is 133 px at 1x (266 px at 2x), centred horizontally. The wrist and smoke fill the top of the canvas.
  - **Orientation:** wrist and lime smoke at the top (toward the skull's jaw), fingers pointing down toward the board. Paint left and right separately; do not flip one to make the other.
  - **Poses:** `grip` is fingers hooked over a rail edge, fingertips touching the canvas bottom at horizontal centre (anchor about `(80, 254)` at 1x). `reach` is open, fingers spread, coming down at a slight angle. `pinch` is thumb and two fingers closed around an empty space about 0.45 × 133 px wide, which is the crown of a piece. `release` is fingers opening upward above that point.
  - **Style:** weathered ivory bone, fine cracks, a little moss in the crevices, soft lime rim light, the ends of the radius and ulna and the carpal knuckles visible, running into `#39ff14` / `#7CFC00` wrist smoke. No full arm, no new colours. Match `web/static/art/creatures/skull-green-eyes.webp`.
  - **Format:** WebP at about quality 85 with alpha, and a PNG of the same pixels. Each 1x WebP is under about 25 KB.
  - **Report back:** the anchor pixel `(x, y)` for each of the eight poses. T33 copies those anchors into `hand-assets.js`. Add a provenance line to `web/static/art/README.md`.
  - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.10_

---

### Wave 1: pure geometry and the carry planner

- [x] 5. **T01 Property helper and legal-move generator**
  - Files: `web/src/lib/break/chess/sentinel/test-arbitraries.js` (new), `web/src/lib/break/chess/sentinel/test-arbitraries.test.js` (new). Also `web/package.json` and `web/package-lock.json` only if H02(a) approves `fast-check`.
  - Red: test that `forAll(arbitrary, predicate)` runs 100 cases. Test that `legalMove()` returns `{ before, move }` where `new Chess(before).move(move)` succeeds and `move` appears in `game.moves({ verbose: true })`. Test that `move` has `from`, `to`, `piece`, `color` and `flags`. Test that the seeded table is used when `fast-check` is absent. Run them; they fail because the module is missing.
  - Green: `legalMove()` plays 0–60 random legal plies with `chess.js` 1.4.0 from the start position, or from one of three hand-written FENs (castling both sides for both colours, en passant for both colours, promotion with and without capture). It then picks one legal move. `forAll` wraps `fc.assert` with `numRuns: 100`, or runs the seeded table. Also export `orientation()` and `boardWidth()` (200 to 1200 px).
  - Check: `npm --prefix web run test -- sentinel/test-arbitraries`, then `npm --prefix web run check`.
  - _Requirements: 18.1, 18.4_

- [x] 6. **T02 Square mapping (`squareCell`, `squarePoint`)**
  - Files: `web/src/lib/break/chess/sentinel/geometry.js` (new), `web/src/lib/break/chess/sentinel/geometry.test.js` (new).
  - Red: hand-derived literals for the rect `{left: 20, top: 40, width: 640, height: 640}` (sq = 80). `a8` white is `(60, 80)`. `h1` white is `(620, 640)`. `h8` white is `(620, 80)`. `a1` white is `(60, 640)`. `e2` black is `(300, 160)` (not the design's `(340,120)`; see Notes). Test that `squareCell` throws `RangeError` for `i9`. Property 1 (`// Feature: chess-bot-v3, Property 1`): the 64 squares map to 64 distinct centres inside the rect; the black point is the white point rotated 180° about the rect centre; the grip anchors match for both orientations (the grips come in T04). Run them; they fail.
  - Green: `squareCell` with `fileIndex = file − 'a'` and `rankIndex` from 1 to 8. White: `col = fileIndex`, `row = 8 − rankIndex`. Black: `col = 7 − fileIndex`, `row = rankIndex − 1`. `squarePoint` returns `rect.left + (col + 0.5) × sq` and `rect.top + (row + 0.5) × sq`, where `sq = rect.width / 8`. Also `squareUnits(square, orientation)` returns the same in board units.
  - Check: `npm --prefix web run test -- sentinel/geometry`, then `npm --prefix web run check`.
  - _Requirements: 4.2, 4.3, 4.4, 2.7, 18.1_

- [x] 7. **T03 Hover point and right-edge mirror**
  - Files: `web/src/lib/break/chess/sentinel/geometry.js`, `web/src/lib/break/chess/sentinel/geometry.test.js`.
  - Red: Property 2 (`// Feature: chess-bot-v3, Property 2`) with `forAll` over squares, orientations and widths from `[0.5, 0.9]`. The hover is the cell centre plus `+0.25` in `u` and `−0.05` in `v`, except when `u + w/2 > 8`, which gives `−0.25` in `u`. The box `[u − w/2, u + w/2]` stays inside `[0, 8]`. Literal: `h1` with `w = 0.5` on white mirrors to `u = 7.25`. Run it; it fails.
  - Green: `hoverUnits(square, orientation, handWidthUnits)` returns `{ u, v, mirrored }`.
  - Check: `npm --prefix web run test -- sentinel/geometry`, then `npm --prefix web run check`.
  - _Requirements: 4.8, 18.1_

- [x] 8. **T04 Hand widths and grip anchors**
  - Files: `web/src/lib/break/chess/sentinel/geometry.js`, `web/src/lib/break/chess/sentinel/geometry.test.js`.
  - Red: `handWidthUnits('reach', false)` is `1.0`, and `handWidthUnits('pinch', false)` is `0.9`. Both are multiplied by `0.85` when `small` is true. Test `gripAnchors(0.32)` gives `v = −0.16` and `u` values `2.4` and `5.6` (`GRIP_OFFSET = 1.6`, from design N1). Property 16 (`// Feature: chess-bot-v3, Property 16`): for any rail, the fingertip point `v` is at most 0, so it is above the Playable_Rect top. Property 16 holds by construction, so the test says so in a comment. Run them; they fail.
  - Green: export `GRIP_OFFSET = 1.6`, `handWidthUnits(pose, small)` and `gripAnchors(railUnits)`. The `pinch` hand width is 0.9 and the `reach`, `grip` and `release` hand widths are 1.0.
  - Check: `npm --prefix web run test -- sentinel/geometry`, then `npm --prefix web run check`.
  - _Requirements: 2.5, 2.7, 13.1, 13.2_

- [x] 9. **T05 Measure the playable rect from the mounted board**
  - Files: `web/src/lib/break/chess/sentinel/geometry.js`, `web/src/lib/break/chess/sentinel/geometry.test.js`.
  - Red: stub element objects with a `getBoundingClientRect` returning literals. Test that `measurePlayable(board, container)` uses the `rect.border-inner` child when it exists. Test that it falls back to an inset of `width / 25` when the child is missing. Test that it returns `null` for a `null` board and for width 0. Run them; they fail.
  - Green: `measurePlayable(boardEl, container)` returns `{ rect, sq, rail }` relative to the container, or `null`. Keep all DOM access inside this one function.
  - Check: `npm --prefix web run test -- sentinel/geometry`, then `npm --prefix web run check`.
  - _Requirements: 4.5, 4.7, 16.1, 18.1_

- [x] 10. **T06 Move helpers (`pieceSymbol`, `capturedSquare`, `castleRook`, `moveKind`)**
  - Files: `web/src/lib/break/chess/sentinel/carry-plan.js` (new), `web/src/lib/break/chess/sentinel/carry-plan.test.js` (new).
  - Red: literal tests. `pieceSymbol('b', 'q')` is `'bq'`. `capturedSquare` on a normal capture is `to`. On en passant (flag `e`, `from = d5`, `to = e6`) it is `e5`. On a non-capture it is `null`. `castleRook` gives `h1→f1`, `a1→d1`, `h8→f8`, `a8→d8` for the colour and flag, and `null` otherwise. `moveKind` returns one of `quiet`, `capture`, `en_passant`, `castle`, `promotion`, `promotion_capture`. Property 6 (`// Feature: chess-bot-v3, Property 6`): for any legal capturing move from `legalMove()`, the captured square in the position before the move holds an opposite-colour piece of type `move.captured`. Run them; they fail.
  - Green: implement the four helpers, with the TypedDefs from `design.md`.
  - Check: `npm --prefix web run test -- sentinel/carry-plan`, then `npm --prefix web run check`.
  - _Requirements: 6.1, 6.3, 7.5, 8.2, 5.7_

- [x] 11. **T07 Quiet move plan and input validation**
  - Files: `web/src/lib/break/chess/sentinel/carry-plan.js`, `web/src/lib/break/chess/sentinel/carry-plan.test.js`.
  - Red: literal hook list for `e7e5` (black, quiet): `hide e7` at 780 ms, `reveal` at 1842 ms, in that order, with nothing else. Literal `TIMINGS` phase boundaries: eyes 0–420, reach 420–780, grasp_lift 780–1090, carry 1090–1610, place 1610–1900, return 1900–2300. Total 2300. Property 5 (`// Feature: chess-bot-v3, Property 5`): one `reveal`, last, at 80% of the final `place`. Property 7 (`// Feature: chess-bot-v3, Property 7`): quiet plans run 2000–2500 ms and each phase is within ±20% of its range. Test that `planCarry` with a missing field throws `TypeError`, and with a flag letter outside `n b e c p k q` also throws. Test that the plan from the full move equals the plan from a copy holding only the seven required fields. Run them; they fail.
  - Green: `planCarry(move, { orientation, small })` builds the segments and hooks for quiet moves with the `TIMINGS` table. Then `chooseHand(move, orientation)`: right hand unless origin col ≤ 3 and the right hand would leave the rect (design N2). Add `validate` at the top.
  - Check: `npm --prefix web run test -- sentinel/carry-plan`, then `npm --prefix web run check`.
  - _Requirements: 1.1, 1.2, 5.1, 5.2, 5.3, 5.4, 5.6, 5.8, 18.1_

- [x] 12. **T08 Capture, en passant and small-board sequencing**
  - Files: `web/src/lib/break/chess/sentinel/carry-plan.js`, `web/src/lib/break/chess/sentinel/carry-plan.test.js`.
  - Red: literal capture plan (desktop) for a fixed capturing FEN. Off-hand `reach` 420–780 to the captured square, `pluck` 780–1090 with `clear(captured)` at 780, `carry_off` 1090–1390 toward the nearer side (`col ≤ 3` to the left edge), `return` 1390–1790. The off-hand fades 300 ms. Total 2300. Literal en-passant test: the pluck is from `e5`, not `e6`. Literal small-board capture: total 3270 ms, moving hand starts at 1390, reveal at 2812. Property 6 and Property 5 for captures, with every `clear` before the `reveal` (`// Feature: chess-bot-v3, Property 5 and 6`). Run them; they fail.
  - Green: extend `planCarry` for `capture`, `en_passant` and `small` (the small-board sequence in `design.md`). The lift is 0.20 × sq on small boards, 0.30 × sq on desktop.
  - Check: `npm --prefix web run test -- sentinel/carry-plan`, then `npm --prefix web run check`.
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 13.2, 13.3_

- [x] 13. **T09 Castling plan**
  - Files: `web/src/lib/break/chess/sentinel/carry-plan.js`, `web/src/lib/break/chess/sentinel/carry-plan.test.js`.
  - Red: Property 8 (`// Feature: chess-bot-v3, Property 8`): for any legal castle from `legalMove()`, the rook squares match `castleRook`, the king's `place` hook is before the rook's `hide`, the rook arc and lift are lower than the king's, and the total is 1.6 to 2.0 times the quiet total. Literal `e1g1` (white, from the start-like FEN with the castle legal): king `place` at 1842, rook `hide h1` at 2500, `reveal` at 3350, total 3800. Test that only one piece is airborne at any time (`airborneAt` is added in T12, so write this test in T12). Run them; they fail.
  - Green: castling plan per the design: king carry as quiet (`place` hook at 1842 sets the king), `hold` 1900–2200, rook `reach` 2200–2500, rook `grasp_lift` 2500–2750 (lift 0.15 × sq), rook `carry` 2750–3150 (arc 0.10 × sq), rook `place` 3150–3400 with `reveal` at 3350, `return` 3400–3800.
  - Check: `npm --prefix web run test -- sentinel/carry-plan`, then `npm --prefix web run check`.
  - _Requirements: 7.1, 7.2, 7.3, 7.5, 7.6_

- [x] 14. **T10 Promotion plan**
  - Files: `web/src/lib/break/chess/sentinel/carry-plan.js`, `web/src/lib/break/chess/sentinel/carry-plan.test.js`.
  - Red: Property 9 (`// Feature: chess-bot-v3, Property 9`): for any legal promotion (with or without capture), the carried track starts as the pawn symbol, its `swap` targets `pieceSymbol(color, promotion)`, the swap starts at 1610, lasts 180 ms, and ends before the `reveal`. Literal: `e7e8q` (white promotion) has `swap` `{ at: 1610, duration: 180, symbol: 'wq' }` and a reveal at 1842. Run it; it fails.
  - Green: add the `swap` field to the carried `PieceTrack` for promotion, and combine it with the capture plan for promoting captures.
  - Check: `npm --prefix web run test -- sentinel/carry-plan`, then `npm --prefix web run check`.
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

---

### Wave 2: frame function, eyes, presentation, motion seam and runner

- [x] 15. **T11 Easing and arc**
  - Files: `web/src/lib/break/chess/sentinel/carry-frame.js` (new), `web/src/lib/break/chess/sentinel/carry-frame.test.js` (new).
  - Red: `cubicBezier(0.2, 0.9, 0.25, 1.15)` at 0 is 0 and at 1 is 1. Smoothstep at 0.5 is 0.5. Property 11 (`// Feature: chess-bot-v3, Property 11`): `arcPoint(a, b, s, arc)` equals `a` at `s = 0` and `b` at `s = 1`. Its `v` is never below the straight line. Its lift peaks at `s = 0.5` and equals `arc`. `s` is clamped to `[0, 1]`. Run them; they fail.
  - Green: `cubicBezier(x1, y1, x2, y2)` with about 25 lines of Newton iteration, and `arcPoint`. Also `smoothstep`.
  - Check: `npm --prefix web run test -- sentinel/carry-frame`, then `npm --prefix web run check`.
  - _Requirements: 5.5, 13.2_

- [x] 16. **T12 Phase at a time and airborne count**
  - Files: `web/src/lib/break/chess/sentinel/carry-frame.js`, `web/src/lib/break/chess/sentinel/carry-frame.test.js`.
  - Red: literal: `phaseAt(e7e5 plan, 500)` gives `{left:'reach', right:'grip'}` (the right hand is the moving hand). At 1500 the moving hand is in `carry`. Property 4 (`// Feature: chess-bot-v3, Property 4`), first half: for any legal move, any `t` from −100 to total + 100, `phaseAt` returns one phase per hand. Property 10 (`// Feature: chess-bot-v3, Property 10`): `airborneAt(plan, t) ≤ 1` for small boards and castling, and `≤ 2` otherwise. Test the castle plan from T09 with `airborneAt` (the one-piece-in-air check from T09). Run them; they fail.
  - Green: `phaseAt(plan, t)` returns `grip` outside segments. `airborneAt(plan, t)` counts tracks with `start ≤ t < end`.
  - Check: `npm --prefix web run test -- sentinel/carry-frame`, then `npm --prefix web run check`.
  - _Requirements: 5.3, 7.4, 13.3_

- [x] 17. **T13 Frame in board units (hand size and total)**
  - Files: `web/src/lib/break/chess/sentinel/carry-frame.js`, `web/src/lib/break/chess/sentinel/carry-frame.test.js`.
  - Red: Property 3 (`// Feature: chess-bot-v3, Property 3`): for any `t`, hand `widthUnits` is 1.0 at rest and at most 0.9 while in `reach`, `grasp_lift`, `carry`, `place`, `pluck` or `carry_off`, and multiplied by 0.85 on small boards. Property 4 second half (`// Feature: chess-bot-v3, Property 4`): `frameAt` returns finite numbers only, every hand's segments are contiguous and ordered, and at `t ≥ total` both hands are `grip` at their anchors with no airborne piece. Literal: `frameAt(e7e5 plan, 0)` is the rest frame. Run them; they fail.
  - Green: `frameAt(plan, t, orientation, small)` returns `{ t, hands, pieces, look, headGaze, phase }` in board units. Use the easing from T11 per phase. Never return `NaN`.
  - Check: `npm --prefix web run test -- sentinel/carry-frame`, then `npm --prefix web run check`.
  - _Requirements: 5.1, 5.3, 13.1, 13.2, 16.7_

- [x] 18. **T14 Eyes and head: look, head gaze, wrist, due hooks**
  - Files: `web/src/lib/break/chess/sentinel/carry-frame.js`, `web/src/lib/break/chess/sentinel/carry-frame.test.js`.
  - Red: Property 13 second half (`// Feature: chess-bot-v3, Property 13`): during a carry, `lookAt(plan, t)` equals the look of the carried piece at `t + 200`. `lookFromSquare(square).x` equals `7/8` times the route value `(file − 3.5)/3.5`. Literal: `wristAngle` clamps to ±35. `dueHooks(plan, 780, 1842)` returns the `hide` at 780 and the `reveal` at 1842, not an earlier one, in plan order. Run them; they fail.
  - Green: `lookAt(plan, t, orientation)` uses `PUPIL_LEAD_MS = 200`. `headGazeAt(plan, t, orientation)`, `wristAngle(hand, jaw)`, and `dueHooks(plan, fromT, toT)`.
  - Check: `npm --prefix web run test -- sentinel/carry-frame`, then `npm --prefix web run check`.
  - _Requirements: 3.3, 3.4, 3.5, 9.2_

- [x] 19. **T15 Pupils, socket geometry and rest look**
  - Files: `web/src/lib/break/chess/sentinel/eyes.js` (new), `web/src/lib/break/chess/sentinel/eyes.test.js` (new).
  - Red: Property 12 (`// Feature: chess-bot-v3, Property 12`): for any `x ∈ [−1, 1]` and `y ∈ [0, 1]`, the centre and 16 rim points of each pupil lie inside its socket ellipse. Literal: `restLook(0.5)` is `{x: 0.175, y: 0.7}`. Socket constants are `left: {cx:135, cy:252, rx:23, ry:26}` and `right: {cx:306, cy:267, rx:25, ry:30}` on the 512 × 512 raster. Property 13 first half (`// Feature: chess-bot-v3, Property 13`): `lookFromSquare(square).y` increases with the on-screen row, and `gazeYFromMove(move, orientation)` is `null` with no move. Run them; they fail.
  - Green: `restLook(gaze)` returns `{x: gaze × 0.35, y: 0.7}`. `lookFromSquare(square, orientation)` and `gazeYFromMove(move, orientation)` use the mapping from T02. `pupilOffsets(look)` places each pupil with radius `0.42 × min(rx, ry)`.
  - Check: `npm --prefix web run test -- sentinel/eyes`, then `npm --prefix web run check`.
  - _Requirements: 3.1, 3.2, 3.3, 3.7_

- [x] 20. **T16 Presentation resolver**
  - Files: `web/src/lib/break/chess/sentinel/present-mode.js` (new), `web/src/lib/break/chess/sentinel/present-mode.test.js` (new).
  - Red: Property 14 (`// Feature: chess-bot-v3, Property 14`), with one example per rule, in this order: `reviewing` gives `review`. `reducedMotion` or `!reactionAllowed` gives `snap`, with a `clear` before one `reveal`, and when hands are available one `hand_at` on `move.to` for 400 ms, then `hand_grip`. `!handsAvailable` or `!boardMeasured` gives `slide`. `!spriteReady` gives `snap` with no `hand_at`. Otherwise `carry`. Test that snap steps contain no interpolated position. Run them; they fail.
  - Green: `resolvePresentation(inputs, move, plan)`, first match wins, using the order in `design.md`.
  - Check: `npm --prefix web run test -- sentinel/present-mode`, then `npm --prefix web run check`.
  - _Requirements: 1.6, 11.2, 11.3, 11.4, 11.6, 12.6, 16.3_

- [x] 21. **T17 Motion seam and local adapter**
  - Files: `web/src/lib/break/chess/sentinel/motion.js` (new, one re-export line), `web/src/lib/break/chess/sentinel/motion-adapter.svelte.js` (new), `web/src/lib/break/chess/sentinel/motion-adapter.svelte.test.js` (new).
  - Red: Property 17 (`// Feature: chess-bot-v3, Property 17`): for any combination of `reducedMotion`, `documentHidden` and `onScreen`, `loopsRunning` is true exactly when motion is not reduced, the document is visible and the element is on screen. `reactionAllowed` is false whenever motion is reduced. Test with a fake `matchMedia`, `document.hidden` with `visibilitychange`, and a fake `IntersectionObserver`. Test that a missing observer means on screen. Run them; they fail.
  - Green: the adapter exports `loopsRunning`, `reactionAllowed` and `createMotion(element)` (returning `running` and `reducedMotion`) with the same signatures as spec 1. Its header comment says it is replaced by spec-1 T15 and T16 (task T34). `motion.js` re-exports from the adapter. If H01 says spec 1 is merged, use the spec-1 import here instead and delete nothing.
  - Check: `npm --prefix web run test -- sentinel/motion-adapter`, then `npm --prefix web run check`.
  - _Requirements: 12.1, 12.3, 12.4_

- [x] 22. **T18 Carry runner**
  - Files: `web/src/lib/break/chess/sentinel/carry-runner.svelte.js` (new), `web/src/lib/break/chess/sentinel/carry-runner.svelte.test.js` (new).
  - Red: Property 15 (`// Feature: chess-bot-v3, Property 15`) with fake `now` and `requestFrame`. For any increasing frame schedule (including large jumps and duplicates), `play` applies each hook once in plan order and calls `onReveal` once. `finishNow` mid-carry applies the remaining hooks in order, with none repeated. `cancel` mid-carry runs no further hook and sets `frame` to `null`. Run them; they fail.
  - Green: `createCarryRunner({ now, requestFrame, cancelFrame })` with `$state.raw` for `frame` and `active`, and methods `play`, `finishNow` and `cancel`. Orientation and `small` are read through getters on every frame. Calling `play` while active calls `finishNow` first.
  - Check: `npm --prefix web run test -- sentinel/carry-runner`, then `npm --prefix web run check`.
  - _Requirements: 1.5, 1.7, 12.5, 16.8_

---

### Wave 3: components

- [x] 23. **T19 SkullSentinel pupils (`test-change: BRK-2`)**
  - Files: `web/src/lib/break/chess/SkullSentinel.svelte`, `web/src/lib/break/chess/SkullSentinel.test.js`.
  - Red: first confirm `BRK-2` exists in `docs/requirements.md`. Then change the existing "no svg" assertion to: the only `svg` is `.skull-pupils`, and the raster `img` is still present. Add the marker `// test-change: BRK-2` in the same edit. Add a test that the pupils move with a `look` prop (`{x: 1, y: 0.7}` moves the right pupil right). Add a test that `data-motion="off"` is set from `motion="off"`. Run it; it fails.
  - Green: add props `look = null` and `motion = 'on'`. Add a sibling `<svg class="skull-pupils" viewBox="0 0 512 512" aria-hidden="true" focusable="false">` with a `clipPath` of the two socket ellipses and two `circle`s filled `#39ff14`, plus a smaller catchlight in `#7CFC00`. Use `mix-blend-mode: screen`. The pupils follow `pupilOffsets(look ?? restLook(clamped))`. Keep every other existing assertion passing unchanged.
  - Check: `npm --prefix web run test -- SkullSentinel`, then `npm --prefix web run check`, then `npm --prefix web run build`.
  - _Requirements: 3.1, 3.6, 3.7, 10.6, 12.4_

- [x] 24. **T20 Skull sway, pitch and scan (motion budget)**
  - Files: `web/src/lib/break/chess/SkullSentinel.svelte`, `web/src/lib/break/chess/SkullSentinel.test.js`, `web/src/lib/break/chess/sentinel/source-check.test.js` (new, the first check only).
  - Red: a source check that `skull-patrol` is removed from `SkullSentinel.svelte`, and that `skull-sway` runs 8–10 s with `translateX(±3%)` and `rotateY(±4deg)`. A test that the idle pitch is `rotateX(-16deg)`. A test that `thinking` keeps `skull-scan` with pitch −16 to −18 deg. Run them; they fail.
  - Green: replace the 12 s `skull-patrol` in `idle` and `watching` with `skull-sway` (9 s, ease-in-out). Set the constant `rotateX(-16deg)` pitch. Keep `move`, `capture`, `check`, `victorious`, `defeated` and `draw` keyframes. Put `[data-motion='off'] *` under `animation-play-state: paused`.
  - Check: `npm --prefix web run test -- SkullSentinel sentinel/source-check`, then `npm --prefix web run check`, then `npm --prefix web run build`.
  - _Requirements: 2.3, 2.4, 12.4, 17.5_

- [x] 25. **T21 Hand asset map and development placeholders**
  - Files: `web/src/lib/break/chess/sentinel/hand-assets.js` (new), `web/src/lib/break/chess/sentinel/hand-assets.test.js` (new), `web/static/art/chess/hands/placeholder/` (new folder: copies of the concept PNGs and a `README.md`).
  - Red: test that `poseForPhase` maps `grip`→`grip`, `eyes`→`grip`, `reach`→`reach`, `grasp_lift`, `carry`, `pluck` and `carry_off`→`pinch`, `place` and `hold`→`release`, `return`→`reach`. Test that `HANDS_MODE` is `'placeholder'` in dev and `'off'` otherwise (mock `import.meta.env.DEV`). Test that `handArt('off')` returns `null`. Test that the placeholder folder holds the six concept PNGs from `docs/design-refs/chess-bot-v3/refs/concept-assets/` and that its `README.md` says "concept only, not for production". Run them; they fail.
  - Green: copy `hand-idle-{left,right}.png`→`grip`, `hand-hover-{left,right}.png`→`reach` and `release`, `hand-tap-{left,right}.png`→`pinch` into the placeholder folder. `handArt(mode)` returns the per-hand, per-pose map with `src`, `width`, `height` and `anchor`. Anchors are placeholders until T33.
  - Check: `npm --prefix web run test -- sentinel/hand-assets`, then `npm --prefix web run check`, then `npm --prefix web run build`.
  - _Requirements: 15.2, 15.6, 15.9_

- [x] 26. **T22 Board geometry (reactive measurement)**
  - Files: `web/src/lib/break/chess/sentinel/board-geometry.svelte.js` (new), `web/src/lib/break/chess/sentinel/board-geometry.test.js` (new).
  - Red: test that `createBoardGeometry` measures after mount (with a stub board). Test that `remeasure()` updates `value` after a stub size change. Test that with no `ResizeObserver` it measures on `resize`. Test that `value` is `null` for an unmounted board or width 0. Test that the effect's cleanup disconnects the observer. Run them; they fail.
  - Green: `createBoardGeometry(getBoardEl, getContainer)` returns `{ value }` with `$state.raw`. Use one `ResizeObserver` (guarded), `orientationchange`, and `resize` as fallback. Each `$effect` returns its cleanup.
  - Check: `npm --prefix web run test -- sentinel/board-geometry`, then `npm --prefix web run check`.
  - _Requirements: 4.1, 4.5, 4.6, 4.7, 16.1_

- [x] 27. **T23 SentinelHands: idle grip, poses, accessibility, image errors**
  - Files: `web/src/lib/break/chess/sentinel/SentinelHands.svelte` (new), `web/src/lib/break/chess/sentinel/SentinelHands.test.js` (new). Apply the Impeccable and svelte skills.
  - Red: component tests. Root has `aria-hidden="true"` and computed `pointer-events: none`. No focusable element (`a, button, input, [tabindex]` is empty). Images have `alt=""`, `draggable="false"`, `width` and `height`. With `frame = null` both hands use `grip`. With `geometry = null` nothing renders. An image `error` event hides that hand and calls `onhanderror`. Pose `check` adds the flinch class. Pose `victorious` uses `release`. Pose `defeated` drops the hands 3 px. Run them; they fail.
  - Green: a root `div.sentinel-hands` with `position: absolute; inset: … ; pointer-events: none; overflow-x: clip; z-index: 1`. Two `img` hands with the rest pose. The `check` flinch is a 480 ms keyframe of 10 px along the rail. Only `transform` and `opacity` are animated.
  - Check: `npm --prefix web run test -- sentinel/SentinelHands`, then `npm --prefix web run check`, then `npm --prefix web run build`.
  - _Requirements: 2.1, 2.2, 10.2, 10.3, 10.4, 10.5, 13.4, 14.1, 14.2, 14.3, 16.2_

- [x] 28. **T24 SentinelHands: carry drawing, twitch and reduced-motion CSS**
  - Files: `web/src/lib/break/chess/sentinel/SentinelHands.svelte`, `web/src/lib/break/chess/sentinel/SentinelHands.test.js`. Apply the Impeccable and svelte skills.
  - Red: with a `frame` at 1500 ms for `e7e5`, one `<use href="#bp">` exists in an `svg`, and both hands take their `frameAt` transforms. With `snap` set, the hand is at the destination for the snap step. Twitch: a 2° rotate with a 3.5 s period and 2.5 s still, so the twitch repeats no faster than every 3 s. Reduced motion: `.sentinel-hands *` has `animation: none` in the CSS source. Run them; they fail.
  - Green: draw the hands from `frame` using `transform: translate3d(…) rotate(…) scale(…)` and `opacity`, in board units times `sq`. Draw airborne pieces with `<svg viewBox="0 0 40 40"><use href="#…"/></svg>`. Add the reduced-motion block for `.sentinel-hands` (the `animation` and `transition` `none !important`).
  - Check: `npm --prefix web run test -- sentinel/SentinelHands`, then `npm --prefix web run check`, then `npm --prefix web run build`.
  - _Requirements: 2.6, 2.8, 11.7, 13.1, 13.2, 17.5_

---

### Wave 4: bot route and puzzle route

- [x] 29. **T25 Bot route: carry wiring, hooks and reveal**
  - Files: `web/src/routes/break/bot/+page.svelte`, `web/src/routes/break/bot/page.test.js` (new). Apply the svelte skill.
  - Red: with a fake board that records `setPiece` and `setPosition`, a fake clock and a mocked engine returning `e7e5`, test that there is no `setPosition` before 1842 ms and one `setPosition(game.fen(), false)` at 1842. Test `setPiece(e7, null)` at 780. Test that `showLastMove`, `reactToMove` and `refreshStatus` run in `onReveal`. Test the fallback path: `playRandomFallback` goes through `presentBotMove` and keeps the `fallbackNote`. Run them; they fail.
  - Green: add `presentBotMove(move)`, called from `botMove()` after `applyUci` and from `playRandomFallback()` after `game.move`. It calls `resolvePresentation` and runs the carry through `createCarryRunner`. Hooks: `hide`/`clear` → `setPiece(square, null, false)`, `place` → `setPiece(square, symbol, false)`, `reveal` → `setPosition(game.fen(), false)`. `onReveal` runs `showLastMove`, `reactToMove`, `refreshStatus`, and sets `carrying = false`. Add `handsAvailable = handArt(HANDS_MODE) != null`.
  - Check: `npm --prefix web run test -- break/bot`, then `npm --prefix web run check`, then `npm --prefix web run build`.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 5.4, 5.8, 5.9, 5.11, 16.4_

- [x] 30. **T26 Bot route: input lock, status text and snap and slide modes**
  - Files: `web/src/routes/break/bot/+page.svelte`, `web/src/routes/break/bot/page.test.js`.
  - Red: user input returns `false` while `carrying`. Status reads "The bot is moving." during a carry and "Your move." after the reveal. In reduced-motion mode, `setPosition` is called at once, with no travel class. A capture clears the captured square before the reveal in snap mode. With hands unavailable, the route calls `setPosition(fen, true)` (today's path). Run them; they fail.
  - Green: add the `if (carrying) return false;` guard at the top of the `enableMoveInput` callback. Set and clear the status text. Add the snap and slide branches of `resolvePresentation`.
  - Check: `npm --prefix web run test -- break/bot`, then `npm --prefix web run check`, then `npm --prefix web run build`.
  - _Requirements: 9.3, 9.4, 9.5, 11.2, 11.4, 14.4, 14.5_

- [x] 31. **T27 Bot route: restart, unmount, history review and game end**
  - Files: `web/src/routes/break/bot/+page.svelte`, `web/src/routes/break/bot/page.test.js`.
  - Red: restart mid-carry makes no further board calls after restart, and the hands show the grip with no carried piece. Unmount mid-carry cancels all timers. History review mid-carry runs `finishNow` so the board ends on the live position before the review position is set. A mating bot move opens the result dialog only after the reveal (the dialog is not in the DOM before it). Run them; they fail.
  - Green: `startGame()` and `onDestroy` call `carry.cancel()`, clear the timers, and set `carrying = false`. `reviewMove()` calls `carry.finishNow()` first. Move the outcome to `onReveal` so `refreshStatus()` runs after the piece lands.
  - Check: `npm --prefix web run test -- break/bot`, then `npm --prefix web run check`, then `npm --prefix web run build`.
  - _Requirements: 1.5, 1.6, 1.7, 16.6, 16.7, 16.8_

- [x] 32. **T28 Bot route: motion gating effect and user focus**
  - Files: `web/src/routes/break/bot/+page.svelte`, `web/src/routes/break/bot/page.test.js`.
  - Red: when `motion.running` turns false during a carry, `finishNow` runs and the board ends on the official position (Requirement 12.5). After a user move, the pupils focus the destination for 1200 ms (`lookFromSquare(move.to)`), then release (Requirement 9.2). The focus timer is generation-guarded, so a restart cancels it. Run them; they fail.
  - Green: `$effect` that calls `carry.finishNow()` when `carry.active && !motion.running`. Add `userFocus` with a 1200 ms timer. Pass `look = carry.frame?.look ?? userFocus` and `headGaze` to `SkullSentinel`.
  - Check: `npm --prefix web run test -- break/bot`, then `npm --prefix web run check`, then `npm --prefix web run build`.
  - _Requirements: 9.1, 9.2, 12.5_

- [x] 33. **T29 Layout (`--skull-overlap`) and puzzle idle grip**
  - Files: `web/src/routes/break/bot/+page.svelte`, `web/src/routes/break/puzzle/+page.svelte`, `web/src/routes/break/puzzle/page.test.js` (new, or extend the existing break page test). Apply the impeccable skill (layout) and the svelte skill.
  - Red: the bot route's `.board-shell` has `position: relative`, and `.skull-wrap` has `z-index: 2` with a negative bottom margin from `--skull-overlap`. The `skull-wrap` slot sizes stay 9 rem, 7 rem under 420 px and 13 rem for `large`. The puzzle route renders `SentinelHands` with `frame={null}` only while the status is `playing`, and renders no skull or hands when the daily puzzle fails to load. Run them; they fail.
  - Green: CSS and markup only. Pass `motion` to `SkullSentinel` on both routes. Render `SentinelHands` under the existing `playing || outcome` and `status === 'playing'` conditions, after the board mounts.
  - Check: `npm --prefix web run test -- break`, then `npm --prefix web run check`, then `npm --prefix web run build`.
  - _Requirements: 2.2, 13.5, 13.6, 16.1, 16.5, 19.1_

- [x] 34. **T30 Source and CSS guards for the chess files**
  - Files: `web/src/lib/break/chess/sentinel/source-check.test.js` (extend the file from T20).
  - Red: the chess files import no `gsap`, contain no `.mp4`, `.webm`, `.gif` or `<video`, and contain no `Creepster`. The only hex values in the chess folder are `#39ff14` and `#7CFC00`. Keyframes in `SkullSentinel.svelte` and `SentinelHands.svelte` touch only `transform` and `opacity`. The twitch period is at least 3 s. The reduced-motion block covers `.sentinel-hands`. Run it; it fails if any rule is broken.
  - Green: fix any breach the test finds in the chess files. Do not weaken a check.
  - Check: `npm --prefix web run test -- sentinel/source-check`, then `npm --prefix web run check`, then `npm --prefix web run build`.
  - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 11.7_

- [x] 35. **T31 Development-only preview route (needs H02(b))**
  - Files: `web/src/routes/break/bot/hands-preview/+page.svelte` (new), `web/src/routes/break/bot/hands-preview/+page.js` (new), `web/src/routes/break/bot/hands-preview/page.test.js` (new).
  - Red: `+page.js` throws a 404 when `import.meta.env.DEV` is false (mock it). The page heading reads "Hand motion preview (development only)". The page loads one FEN from a fixed list and plays one listed legal move through `chess.js` and `presentBotMove`. Run them; they fail.
  - Green: `+page.js` sets `prerender = false` and throws `error(404)` in production. The page mounts the real board, `SkullSentinel` and `SentinelHands`, and reuses the same `presentBotMove` code path as the bot route.
  - Check: `npm --prefix web run test -- hands-preview`, then `npm --prefix web run check`, then `npm --prefix web run build` (the route must not appear in the production build output).
  - _Requirements: 18.5, 18.3_

- [ ] 36. **T32 End-to-end checks for the chess pages**
  - Files: `web/e2e/chess-hands.spec.js` (new), following the pattern of `web/e2e/a11y.spec.js`.
  - Red: an axe scan of `/break/bot` during a game reports no violations. At 390 and 1440 px, `document.documentElement.scrollWidth <= window.innerWidth` on both `/break/bot` and `/break/puzzle`. With `emulateMedia({ reducedMotion: 'reduce' })`, `document.getAnimations()` returns nothing under `.sentinel-hands`. The `.sentinel-hands` root has `aria-hidden="true"`. Run it; it fails if the chess pages are not yet wired.
  - Green: fix only the chess pages if the test finds a defect. Do not weaken a check.
  - Check: `npm --prefix web run e2e -- chess-hands.spec.js` against the local dev stack, then `npm --prefix web run check`, then `npm --prefix web run build`. If no browser can run here, leave this task unchecked and log it as "deferred: E2E run" in the blockers file.
  - _Requirements: 13.5, 14.1, 11.1, 18.2_

---

### Wave 5: production art and spec-1 swap

- [ ] 37. **T33 Land the production hand art (needs H04 files)**
  - Files: `web/static/art/chess/hands/hand-{left,right}-{grip,reach,pinch,release}{,@2x}.{webp,png}` (32 files from Brighton), `web/src/lib/break/chess/sentinel/hand-assets.js`, `web/src/lib/break/chess/sentinel/hand-assets.test.js`, `web/static/art/README.md` (provenance line).
  - Red: a test that all 32 files exist, that each PNG has the header size 160 × 256 (1x) or 320 × 512 (2x), and that every pose's `anchor` matches the reported anchor from H04. A test that `HANDS_MODE` is `'production'` in production builds. Run it; it fails until the files exist.
  - Green: copy the anchors from H04 into `hand-assets.js`. Set `HANDS_MODE` to `'production'` for production builds and keep `'placeholder'` in dev. Add the provenance and licence line to `web/static/art/README.md`. Do not delete the placeholder folder yet (H02(c) decides it).
  - Check: `npm --prefix web run test -- sentinel/hand-assets`, then `npm --prefix web run check`, then `npm --prefix web run build`. If H04 files are missing, stop and log the blocker. Do not tick.
  - _Requirements: 15.2, 15.3, 15.4, 15.5, 15.10_

- [ ] 38. **T34 Swap the adapter for spec-1 T15 and T16 (only after spec 1 merges)**
  - Files: `web/src/lib/break/chess/sentinel/motion.js`, `web/src/lib/break/chess/sentinel/motion-adapter.svelte.js` (deleted), `web/src/lib/break/chess/sentinel/motion-adapter.svelte.test.js` (deleted with its module, marker `test-change: BRK-2`).
  - Red: after the swap, `motion.js` must export `loopsRunning`, `reactionAllowed` and `createMotion` from `$lib/motion/motion-core` and `$lib/motion/motion.svelte`. A test confirms the chess tests still pass against those imports (the same names and signatures). Run it; it fails until the spec-1 files exist in `main`.
  - Green: switch the single `motion.js` import line to the spec-1 modules. Delete the adapter and its test in the same change.
  - Check: `npm --prefix web run test`, then `npm --prefix web run check`, then `npm --prefix web run build`. Run this task only when H01 says spec 1 has merged. Otherwise leave it unchecked.
  - _Requirements: 12.2, 12.3_

- [ ] 39. **T35 Final visual check and `final-evidence.md` (Opus model)**
  - Files: `.kiro/specs/chess-bot-v3/final-evidence.md` (new), `.kiro/specs/chess-bot-v3/evidence/` (new PNG stills only; no video). Tuning may change `GRIP_OFFSET` in `geometry.js` and `--skull-overlap` in the bot route. Record every change with before and after shots.
  - Run the dev server locally and check each shot with Playwright (desktop 1440 × 900 and mobile 390 × 844). Use the preview route from T31 for capture, castling and promotion if H02(b) approved it. Otherwise record only the move kinds real games produce.
  - Shots to record: idle grip with user White, idle grip with user Black (flipped board), one quiet bot move (Eyes_Find, Grasp_Lift, mid-Carry, Place_Reveal, Return), one capture with the off-hand pluck, en passant from the side square, castling with the king placed and the rook mid-carry, promotion cross-fade and placed queen, flipped-board carry, reduced motion (hand static at the destination, then the grip, no running animation under `.sentinel-hands`), the check flinch, the victorious, defeated and draw poses, and no horizontal scroll at 390 and 1440 on both routes.
  - For each shot, record the viewport, route, orientation, FEN, move, timestamp in the sequence, the screenshot path, and a pass or fail note against the storyboard and Requirements 2, 5, 6, 7, 8, 11 and 13. If the production art is not in place, say so and say which art was used.
  - Also run `npm --prefix web run test`, `npm --prefix web run check` and `npm --prefix web run build`, and record the results.
  - Check: the evidence file lists every shot with a result, and the three web commands pass. Brighton reviews the file. No commit, push, merge or deploy happens without his yes.
  - _Requirements: 18.5, 18.4, 2.1, 5.1, 6.1, 7.1, 8.1, 11.1, 13.5_

---

## Task Dependency Graph

Waves run in order. Inside a wave, tasks run in the order written, and each one depends on the tasks before it in the same wave.

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2", "3", "4"] },
    { "id": 1, "tasks": ["5", "6", "7", "8", "9", "10", "11", "12", "13", "14"] },
    { "id": 2, "tasks": ["15", "16", "17", "18", "19", "20", "21", "22"] },
    { "id": 3, "tasks": ["23", "24", "25", "26", "27", "28"] },
    { "id": 4, "tasks": ["29", "30", "31", "32", "33", "34", "35"] },
    { "id": 5, "tasks": ["36", "37", "38"] },
    { "id": 6, "tasks": ["39"] }
  ]
}
```

```mermaid
flowchart LR
  W0[Wave 0: H01-H04] --> W1[Wave 1: T01-T10 geometry and planner]
  W1 --> W2[Wave 2: T11-T18 frame, eyes, presentation, motion seam, runner]
  W2 --> W3[Wave 3: T19-T24 SkullSentinel, hands, asset map]
  W3 --> W4[Wave 4: T25-T30 bot and puzzle routes, guards]
  W4 --> W5[Wave 5: T31-T34 preview, E2E, production art, spec-1 swap]
  W5 --> W6[Wave 6: T35 Opus final visual check]
  H04[H04 hand art, Brighton] -.-> W5
  H01[H01 spec-1 gate] -.-> W2
```

- T01 needs H02(a). T31 needs H02(b). T33 needs the H04 files. T34 needs H01 to say spec 1 has merged.
- Chains inside waves: T02→T03→T04→T05 (geometry); T06→T07→T08→T09→T10 (planner); T11→T12→T13→T14 (frame); T15 needs T02 and T04; T16 needs T07–T10; T17 is independent; T18 needs T13; T19 needs T15 and T17; T20 needs T19; T21 needs T04; T22 needs T05; T23 needs T04, T21, T22; T24 needs T13 and T23; T25 needs T16, T17, T18, T21, T24; T26 needs T25; T27 needs T25 and T26; T28 needs T22 and T27; T29 needs T19, T20, T25 and T28; T30 needs T20 and T24; T31 needs T25 and T26; T32 needs T29; T33 needs H04 and T23–T24; T34 needs H01 and T17; T35 needs everything.

## Deferred

These are out of scope for this spec. No task builds them.

- Animating the Puzzle_Route's automatic opponent replies with a hand (requirements 19.1; the puzzle shows the cm-chessboard slide for those replies).
- A promotion picker and hover-and-wait for the user (requirements 19.2; the Bot_Route fixes `promotion: 'q'`).
- Dragging the user's own pieces with a hand (requirements 19.3).
- A thinking hover (requirements 10.1 MAY; the default is both hands on the rail, see H03 Q7).
- A user setting that shortens the carry (requirements open question 10).
- A one-handed capture (requirements open question 3; use only if the two-handed T08 is blocked).
- Changes to `cm-chessboard`, `chess.js`, the engines, the rules code, the server, the database, the API, the skull rasters, palette colours and video files (requirements 19.4 and 19.5).
