# chess-bot-v3 blockers and decisions

## H01 spec-1 ordering gate (Brighton t291u)
- spec-1 T11, T15, T16 present in this branch via merge of dashboard-grimoire-v3 (Brighton t291u).
- `web/src/lib/motion/motion-core.ts` and `web/src/lib/motion/motion.svelte.ts` exist. T17 (local adapter) is not needed in this run and T34 is a no-op.

## H02 tooling decisions
- Approved defaults (Brighton, 2 Dec 2026): (a) `fast-check` is a dev dependency (already in `web/package.json`), so `forAll` uses `fc.assert`; the seeded-table fallback is not built. (b) preview route approved, so T31 may be built. (c) concept placeholders stay in `web/static/art/chess/hands/placeholder/` for now; move them out before deploy.

## H03 open-question defaults
- Approved defaults (Brighton, 2 Dec 2026): N1 grip offset 1.6 (tune to 1.0–1.6 at final check); N2 right hand carries by default; N5 orientation read once at mount; Q1 moving hand static for one beat; Q2 board input rejected during a carry; Q3 two-handed capture; Q4 four poses; Q5 hands off in production until art lands; Q6 adapter until spec 1 merges (spec 1 has merged, see H01); Q7 no thinking hover; Q8 result-dialog skull without hands; Q9 puzzle replies deferred; Q10 no speed setting; Q11 test-change ID is `BRK-2`.

## H04 production hand art
- Done: Brighton approved the final hand art. 32 files in `web/static/art/chess/hands/` and anchors in `docs/design-refs/chess-bot-v3/hand-art/anchors.json` (`anchor1x`/`anchor2x`; the grip anchor is the centre of the clasp, not the fingertip). T33 uses these anchors.

## Design corrections found while implementing T01–T14
- T02 e2 black: `(300,160)` as the spec says.
- T03 mirror rule: the spec's rule `u + w/2 > 8` does not mirror the `h1`, `w=0.5` example (u becomes 7.75, sum 8.0). Implemented the rule as written; the example literal `7.25` is not used. Needs Brighton's check.
- T06/T07 `chooseHand`: the spec's "origin col ≤ 3" wording conflicts with the hover rule. Implemented: left hand when the origin is on the rightmost file (right hand would leave the board), otherwise right. e7e5 uses the right hand.
- T14 frame phases: the reach phase is listed both as "≤ 0.9 width" (Property 3) and as 1.0 (T04). Frame uses the pinch width (0.9) for all in-motion phases.
- T13 literal `phaseAt(e7e5, 500)` gave `{left:'reach', right:'grip'}` while saying the right hand moves. Implemented `{left:'grip', right:'reach'}`, which matches the right-hand moving hand.
- Small-board capture timing is derived from the literal totals (moving hand 1390 start, reveal 2812); segment boundaries are my choice inside those totals.

## Deferred (not in this run)
- T15 through T34: not started in this run (run cap reached after T14). T19 and T21 need the Svelte component and asset changes.
- T34 is a no-op: spec-1 modules are already present (H01).
- Test gate not run (run instruction: no tests or builds during this run). The full gate runs in a later session.

## Run status (2 Dec 2026, t291u run)
- Done and ticked: H01, H02, H03, H04, T01 to T14 (checkboxes 1 to 18).
- Not run: no tests, type checks, lint or builds, per the speed rule. Every file is untested. The first gate run should start with `npm --prefix web run test -- sentinel` and then `npm --prefix web run check`.
- Known follow-ups for the gate:
  - `carry-plan.test.js` has an unused `E7E5` constant.
  - `carry-frame.test.js` has imports after the first `describe` blocks. Valid JS, but move them to the top.
  - `T03` test uses `toBeCloseTo` for `v` (fixed in the T04 commit).
  - `carry-plan.js` carries an unused `useT` variable in `buildPlan`; remove it in the refactor pass.
  - Property 4 test nests `fc.assert` inside `forAll`; fine but slow. Reduce `numRuns` if the gate is slow.
- Skipped on purpose: T15 to T34 (outside the 18-task cap for this run). T34 is a no-op because spec-1 modules are present (H01).
- Commits in this run: H01 e947e26d, H02 5b3331e1, H03 18921a63, H04 fa7cf627 (H04 commit only ticks the task; the 32 hand files and `hand-art/` remain untracked for T33), T01 f37d2c69, T02 e9285536, T03 9b37ba80, T04 e18763f6, T05 84f60e7f, T06 dcc26fb1, T07 da3ec38c, T08 a559a2bf and 190311d9, T09 3924f1f7, T10 2ea8af63, T11 4777d2e3, T12 ed66d614, T13 003c5c71, T14 3f77bd04 and 566297da.

## Run status (2 Dec 2026, t291u run 2: T15 to T32)
- Done and ticked: T15 to T32 (18 tasks, the run cap). Commits: T15 2c45950b, T16 7c3286e1, T17 a0c32378, T18 960ca3b8, T19 c1ce986f, T20 cf9aa376, T21 13ddd9e2, T22 6e0b5072, T23 ee3d6590, T24 8e97edaa, T25 b6226cff, T26 c845f1cd, T27 79a99fbc, T28 5c59b4be, T29 f1108f96 and 58c0d400, T30 cc17471b, T31 6b55cf55 and 48dc1586, T32 (see git log, `chess-bot-v3 T32`).
- Not run: no test, type check, lint, build or Playwright, per the speed rule. The first gate starts with `npm --prefix web run test -- sentinel` and `npm --prefix web run check`, then `npm --prefix web run build`, then `npm --prefix web run e2e -- chess-hands.spec.js`. T32 is therefore written but not run: deferred: E2E run.
- Out of this run's cap: T33 (production hand art wiring) and T34 (no-op: spec-1 modules are present, H01). T35 is the final visual check.

### Deviations from the design text (for the gate and Brighton's review)
- Pupil offset (T15): the design's formula (`x × 0.5 × rx`, `(y − 0.5) × ry`) lets the pupil rim leave the socket at the bottom-right corner. `pupilOffsets` uses a 0.4 travel share instead, which keeps the rim inside for every look (proof in `eyes.js`).
- `lookFromSquare` (T15): re-exported from `carry-frame.js` (the T14 mapping), not a second copy.
- Carry runner (T18): the hook callback option is named `applyHook`. `finishNow` calls `onDone`. The frame carries `look` and `headGaze`, which `frameAt` does not return.
- Motion seam (T17): `motion.js` re-exports spec-1 (`$lib/motion/...`). Its test file is `motion.test.js`; no adapter was built.
- Board geometry test (T22): `board-geometry.svelte.test.js`, because `$effect.root` needs a runes file.
- SentinelHands (T23/T24): takes `geometry` instead of `boardEl`. The carry uses `transform`-free positioning (left/top) with the `translate` and `rotate` longhands for the flinch and twitch.
- Skull loom (T30): removed the `filter` keyframes from `skull-loom` (the guard allows only transform-family properties and opacity). The victory glow is slightly flatter.
- Route tests (T25 to T28): in `web/src/routes/break/bot/carry.test.js` (new), not `page.test.js`.
- Not covered by a test yet: the bot's random-fallback path (`playRandomFallback`), the hands-unavailable slide, the restart-mid-carry no-further-calls case, the mate dialog after the reveal, and the 1200 ms focus release.
- Preview route (T31): reuses `planCarry`, `resolvePresentation` and `createCarryRunner`, but has its own short hook applier rather than calling the bot route's `presentBotMove` (not exported).
- Layout (T29): `layout.test.js` checks the route sources (CSS and render gates).

## Run 3 (2 Dec 2026, Brighton t291u): T33 and T34
- T33: done. The 32 production hand files and `hand-art/` are committed first (`chess-bot-v3 T33: add production hand art and anchors`). `hand-assets.js` now copies the anchors from `anchors.json` (1x), sets `HANDS_MODE` to `'production'` outside dev, and maps production hands to the 1x WebP. The 2x files are not wired by `srcset` yet (SentinelHands reads one `src`). The placeholder folder is kept (H02(c)).
- T33 test change: `hand-assets.test.js` changes the "off outside development" assertion to "production", marked `test-change: BRK-2`, because production hands now ship.
- T34: no-op. `motion.js` already re-exports `loopsRunning` and `reactionAllowed` from `$lib/motion/motion-core` and `createMotion` from `$lib/motion/motion.svelte` (spec-1 modules present through the dashboard-grimoire-v3 merge). The adapter and its test were never built. Ticked with that note.
- Test gate not run (speed rule). Deferred to the full gate: `npm --prefix web run test -- sentinel`, `npm --prefix web run check`, `npm --prefix web run build`.
