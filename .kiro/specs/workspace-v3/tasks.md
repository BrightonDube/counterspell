# Implementation Plan: workspace-v3

## Overview

Implements `requirements.md` and `design.md` in this folder for the problem workspace at `/problems/[slug]`. Read both before any task. Source inputs: `docs/design-refs/workspace-v3/BRIEF.md`, `web/static/art/scene/ANIMATION-NOTES.md`, `docs/design-refs/workspace-v3/refs/`, and `.kiro/steering/workspace-v3.md`.

Waves run in order: Wave 0 (Brighton decisions), Wave A (pure models that import no spec-1 module, can start now), a conditional server slice (only if Brighton approves Requirement 28), Wave B (extensions of spec-1 shared modules, after the gate), Wave C (components), Wave D (verification). The last task is the Opus visual check.

No task is ticked. A task is ticked only after its check command passes and its evidence is in the task report.

## Notes

- **Work in this checkout only.** No worktree, clone or scratch copy. One agent, one cargo or npm build at a time. Before a Rust task, run `pgrep -fa 'kiro-cli|spec-driver|kiro-implement|cargo|rustc'`. If something else is running, stop.
- **No commit, push, merge or deploy.** Brighton must say yes first. This overrides the end-of-spec steps in `.kiro/steering/spec-lifecycle.md`. Never use `git add -A`. Never read `~/.config/counterspell/vault-pass`.
- **Strict TDD.** Write the smallest failing test first. Run it and confirm it fails for the expected reason. Then write the minimum code, and refactor while green. Each task lists its test files first.
- **Check commands.** Web tasks: `npm --prefix web run test -- <name>` for the file under work, then `npm --prefix web run check`. Add `npm --prefix web run build` when a route, component or CSS file changes. Every web gate before a task is ticked: `npm --prefix web run check && npm --prefix web run build && npm --prefix web run test`. Playwright tasks: `npm --prefix web run e2e -- <spec>`. Rust tasks: `cargo fmt --all -- --check`, `CARGO_BUILD_JOBS=4 cargo clippy --workspace --all-targets --all-features --locked -- -D warnings`, `CARGO_BUILD_JOBS=4 cargo test --workspace --all-features --locked`. `pg_` tests run with `-- --ignored pg_<name>` against the throwaway local database. Never write a database URL or password into a file.
- **Disk.** Before a full gate, run `df -h .` and `du -sh target`. If less than 20 GB is free, stop and tell Brighton.
- **Property tests.** Use `fast-check` (added by T01 if absent). Tag each property test `// Feature: workspace-v3, Property N: <text>`, with at least 100 runs.
- **Test integrity.** Never delete, skip or weaken a test to pass. If an existing assertion must change because the requirement changed, change it in the same edit, add `// test-change: <ID>` where `<ID>` exists in `docs/requirements.md`, and name it in the report. A failing test that cannot be fixed cleanly is logged in `docs/kiro-log/workspace-v3-blockers.md`, and the task stays unticked.
- **Rust lesson.** Every Rust task ends with a 3–5 line plain-English Rust lesson in the report.
- **Design skill.** Every UI task applies `.kiro/skills/impeccable/SKILL.md` and the matching `reference/` files, within the decisions in this spec.
- **Fonts and palette.** Geist for headings and text, JetBrains Mono for code and numbers, Creepster only for the COUNTERSPELL wordmark in the shell, and Steel Night tokens from `web/src/app.css` only.
- **Real data only.** Every value comes from a source in the data map (`requirements.md`). Mockup values are never shipped.
- **Existing e2e must keep passing.** `web/e2e/workspace-motion.spec.js` and `web/e2e/workspace-perf.spec.js` already exist. Any task that touches the workspace runs them if the local dev stack is up.
- **Blockers.** Questions for Brighton, and steps that need a real local stack, go to `docs/kiro-log/workspace-v3-blockers.md`. Leave the task unticked and continue with work that does not depend on it.
- **Model.** Every task is sized for claude-haiku-5.5, except the final task (T61), which is for the Opus model.
- **Spec-1 gate.** Waves B and C import spec-1 modules (`web/src/lib/scene/`, `web/src/lib/motion/`, `web/src/lib/shared/`, `web/src/lib/design/`, `web/src/lib/grimoire/CandleStatusIcon.svelte`, `web/src/lib/familiar/seen-result.ts`). Do not start them until H01 is done. Spec-1 modules are never copied.

Task status in this file is `[ ]` for every task. Tasks prefixed `HUMAN` need Brighton. They are not done by an agent.

---

## Tasks

### Wave 0: decisions for Brighton

- [x] 1. **H01 HUMAN: spec-1 ordering gate**
  - Brighton confirms that spec-1 tasks T01 (`page-type.css`), T15 and T16 (motion core and `createMotion`), T17 (`SCENE_LAYERS`), T18–T22 (`SceneStage`, including bats T21), T23 (`Wraith`), T25 (`Skeleton`) and T26–T27 (`seen-result.ts`) are merged into `main` with his yes. Spec-1 T53 (candle icons), T67, T68 and T69 (guards and contrast table) must also be merged before Wave B tasks T28–T30 start.
  - Then this branch is rebased on that `main`. Until then, only Wave A tasks start, and they import no spec-1 module.
  - _Requirements: 1.1, 1.2, 1.4_

- [x] 2. **H02 HUMAN: answer the open questions and approve the conditional items**
  - Confirm or change each of the 13 defaults in `requirements.md`, and record the answers in `docs/kiro-log/workspace-v3-blockers.md`.
  - Approve or decline each conditional item: the `problem` filter on `GET /api/submissions` (T26–T27, Requirement 28); the rail crop mirroring (design N1); the 256 and 512 px mood derivatives and the SVG repoint (design N2, T25); the loud fallback for failed runs without a measured mood (N5); and `fast-check` as a dev dependency (N8, T01).
  - If Requirement 28 is declined, T26–T27 are skipped and the Submissions tab uses the history link (Requirement 11.9).
  - _Requirements: 28.1, 29.4, 30.8_

---

### Wave A: pure models and data contracts (no spec-1 import; may start now)

- [x] 3. **T01 Viewport classes and Property 1**
  - Files: `web/src/lib/workspace/viewport.ts` (new), `web/src/lib/workspace/viewport.test.ts` (new), `web/src/lib/workspace/viewport.property.test.ts` (new), `web/package.json` and `web/package-lock.json` (only if `fast-check` is absent; add as a dev dependency).
  - Red: examples at 767/768, 1023/1024 and 1279/1280. Property 1: for any width, `viewportClass` returns exactly one class, monotone with width.
  - Green: export `BREAKPOINTS` (768, 1024, 1280) and `viewportClass(width)`.
  - Check: `npm --prefix web run test -- viewport`, then `npm --prefix web run check`.
  - _Requirements: 5.1, 6.1, 6.2, 6.3, 30.1_

- [ ] 4. **T02 Reducer fields `stage` and `ghostHuntSeen`**
  - Files: `web/src/lib/runs/reducer.ts`, `web/src/lib/runs/reducer.test.ts`.
  - Red: `stage` moves `queued` → `preparing` on `compiling`, → `running` on `test`, → `judging` on `ghost_hunting` or `bench_start`; `restarted` resets it to `queued` and clears `ghostHuntSeen`; `done` keeps it; `ghostHuntSeen` is set by `ghost_hunting`. Existing tests stay unchanged.
  - Green: add the two additive fields and the transitions. Never move `stage` backward except on `restarted`.
  - Check: `npm --prefix web run test -- reducer`, then `npm --prefix web run check`.
  - _Requirements: 14.2, 14.3, 14.4, 14.5, 14.8, 14.11_

- [ ] 5. **T03 Recorded run-event fixtures**
  - Files: `web/src/lib/workspace/__fixtures__/run-events.ts` (new, test-only), `web/src/lib/workspace/__fixtures__/run-events.test.ts` (new).
  - Red: every fixture sequence parses through `parseEventEnvelope` and reduces through `applyEvent` with no error. Sequences: accepted, wrong answer, runtime error, compile error, time limit, internal error (`retries_exhausted`), restarted, ghost found, ghost not found, Run with samples, Submit with hidden rows.
  - Green: write the fixtures as labelled test data. No production file imports them.
  - Check: `npm --prefix web run test -- run-events`, then `npm --prefix web run check`.
  - _Requirements: 30.2_

- [ ] 6. **T04 Pipeline step model (examples)**
  - Files: `web/src/lib/workspace/pipeline.ts` (new), `web/src/lib/workspace/pipeline.test.ts` (new).
  - Red: idle shows "No run yet" with all steps inactive; `starting` marks Queued active; stage `preparing` completes Queued; `running` completes Preparing; `judging` completes Running; `done` completes all four; `error` stops the stage step with `runOutcomeLabel`; a failed POST stops Queued with the safe message; `restarted` shows "Restarted (attempt n)". Use the T03 fixtures.
  - Green: implement `pipelineModel` and its input type.
  - Check: `npm --prefix web run test -- pipeline`, then `npm --prefix web run check`.
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8_

- [ ] 7. **T05 Pipeline Property 2 and the test-count label (Property 3)**
  - Files: `web/src/lib/workspace/pipeline.property.test.ts` (new), `web/src/lib/workspace/pipeline.ts`, `web/src/lib/workspace/pipeline.test.ts`.
  - Red: Property 2 (at most one active and one stopped step; `done` completes all four; `error` stops the stage step; `restarted` activates Queued; stage moves only forward except on `restarted`). Property 3 (`Running tests (n of m)` for Run, `Running tests (n done)` for Submit, `n` equal to the distinct reported ordinals).
  - Green: fix `pipeline.ts` only where a property finds a gap.
  - Check: `npm --prefix web run test -- pipeline`, then `npm --prefix web run check`.
  - _Requirements: 14.4, 14.11, 2.1, 2.2_

- [ ] 8. **T06 Run duration and Property 4**
  - Files: `web/src/lib/workspace/pipeline.ts`, `web/src/lib/workspace/pipeline.test.ts`, `web/src/lib/workspace/duration.property.test.ts` (new).
  - Red: examples for `formatDuration` (absent, unparsable and negative values give null; below 0.1 s gives "< 0.1 s"; otherwise one decimal in seconds). Property 4 over pairs of timestamps.
  - Green: implement `formatDuration`, and show duration only when the phase is `finished`.
  - Check: `npm --prefix web run test -- duration pipeline`, then `npm --prefix web run check`.
  - _Requirements: 14.10, 2.1_

- [ ] 9. **T07 Result rows model (examples)**
  - Files: `web/src/lib/workspace/result-rows.ts` (new), `web/src/lib/workspace/result-rows.test.ts` (new).
  - Red: empty text "No run yet. Run samples or submit to see results here."; Run in progress gives one row per sample in ordinal order; Submit shows only reported rows; finished gives the summary "n of m passed"; a sample row over `OUTPUT_DISPLAY_CHARS` (from `web/src/lib/workspace/test-rows.ts`) carries the truncation note; hidden rows carry no sample detail; a new run keeps the previous rows labelled "Previous run".
  - Green: implement `resultRows` and its input type.
  - Check: `npm --prefix web run test -- result-rows`, then `npm --prefix web run check`.
  - _Requirements: 15.1, 15.3, 15.4, 15.5, 15.6, 15.8, 15.9_

- [ ] 10. **T08 Result rows Property 5**
  - Files: `web/src/lib/workspace/result-rows.property.test.ts` (new), `web/src/lib/workspace/result-rows.ts`.
  - Red: Property 5 over any sample list, any reported subset, any mode and any previous run. The rows match the ordinal, verdict and time rules, and no hidden row has detail.
  - Green: fix the model only where the property finds a gap.
  - Check: `npm --prefix web run test -- result-rows.property`, then `npm --prefix web run check`.
  - _Requirements: 15.2, 15.3, 15.4, 15.6, 15.9, 2.1_

- [ ] 11. **T09 Outcome model and Property 6**
  - Files: `web/src/lib/workspace/outcome.ts` (new), `web/src/lib/workspace/outcome.test.ts` (new), `web/src/lib/workspace/outcome.property.test.ts` (new).
  - Red: one example per row of the outcome table in `design.md` (accepted, wrong answer, runtime error, compile error, time limit, memory and output limits, `retries_exhausted`, other error). Property 6: `failingOrdinals` ascending; `retries_exhausted` never gives the wrong-answer heading or icon; `selectTab` is `console` only for compile error; `runAgain` only for time limit or an error.
  - Green: implement `outcomeModel`.
  - Check: `npm --prefix web run test -- outcome`, then `npm --prefix web run check`.
  - _Requirements: 16.1, 16.3, 16.4, 16.5, 16.6, 16.7, 16.8_

- [ ] 12. **T10 Statement de-duplication and Property 7**
  - Files: `web/src/lib/workspace/spell-view.ts` (new), `web/src/lib/workspace/spell-view.test.ts` (new), `web/src/lib/workspace/spell-view.property.test.ts` (new).
  - Red: `dedupeStatement` removes the Constraints section only when constraints exist and the Examples section only when samples exist, matching headings case-insensitively. Property 7: other blocks keep their order, and with both flags false the output equals the input.
  - Green: implement `dedupeStatement`.
  - Check: `npm --prefix web run test -- spell-view`, then `npm --prefix web run check`.
  - _Requirements: 8.4, 8.5, 8.6_

- [ ] 13. **T11 Sample rows and spell view, Property 8**
  - Files: `web/src/lib/workspace/spell-view.ts`, `web/src/lib/workspace/spell-view.test.ts`, `web/src/lib/workspace/spell-view.property.test.ts`.
  - Red: confirm the sample `input` shape in `web/src/lib/api/types.ts` first, then write the test to it. `formatSampleRow` gives `fn(args) → expected` with arguments in parameter order. Property 8: each argument and the expected value appear as `JSON.stringify`, with no other value. `spellView` sets `examplesFallback` to `'statement'`, `'none'` or null.
  - Green: implement `formatSampleRow`, the signature line and `spellView`.
  - Check: `npm --prefix web run test -- spell-view`, then `npm --prefix web run check`.
  - _Requirements: 8.1, 8.3, 8.6, 8.7, 2.1_

- [ ] 14. **T12 Run gate and Property 9**
  - Files: `web/src/lib/workspace/run-gate.ts` (new), `web/src/lib/workspace/run-gate.test.ts` (new), `web/src/lib/workspace/run-gate.property.test.ts` (new).
  - Red: the gate reasons in the documented order: no language, editor loading, run in progress, size over limit (both byte counts shown), rate limit wait. Property 9: `enabled` is true only when every condition passes, and the size limit is allowed exactly at the limit.
  - Green: implement `runGate`.
  - Check: `npm --prefix web run test -- run-gate`, then `npm --prefix web run check`.
  - _Requirements: 7.5, 12.6, 12.7, 12.8, 17.2_

- [ ] 15. **T13 Offered languages and Property 10**
  - Files: `web/src/lib/workspace/run-gate.ts`, `web/src/lib/workspace/run-gate.test.ts`, `web/src/lib/workspace/run-gate.property.test.ts`.
  - Red: examples and Property 10 for `offeredLanguages`: the result is the API entries whose id is in `enabledLanguages`, in API order, each once.
  - Green: implement `offeredLanguages`.
  - Check: `npm --prefix web run test -- run-gate`, then `npm --prefix web run check`.
  - _Requirements: 12.2_

- [ ] 16. **T14 Hints client: `nextRung` and `loadRevealedHints`**
  - Files: `web/src/lib/api/hints.ts`, `web/src/lib/api/hints.test.ts`.
  - Red: `next_rung` absent or null gives null; 1–10 gives the number; anything else throws `ContractError`. `loadRevealedHints` parses `ladder` and `next_rung` from `GET /api/hints?submission_id=`, and ignores `ai` and `quota`. Existing `POST` callers unchanged.
  - Green: add the additive parser and client function.
  - Check: `npm --prefix web run test -- api/hints`, then `npm --prefix web run check`.
  - _Requirements: 10.2, 10.6, 2.7_

- [ ] 17. **T15 Hint ladder `hydrate` and `markComplete`, Property 11**
  - Files: `web/src/lib/workspace/hint-ladder.ts`, `web/src/lib/workspace/hint-ladder.test.ts`, `web/src/lib/workspace/hint-ladder.property.test.ts` (new).
  - Red: examples for `hydrate` and `markComplete`. Property 11: over any sequence of requests, replies (matching or not), failures and hydration, the revealed list holds only rungs delivered for the same request, in ascending order, once each; a failure never removes a rung; at most one rung is pending; after `markComplete` no rung is requested.
  - Green: add the two functions. Existing tests stay unchanged.
  - Check: `npm --prefix web run test -- hint-ladder`, then `npm --prefix web run check`.
  - _Requirements: 10.3, 10.4, 10.5, 10.6_

- [ ] 18. **T16 Submission client option and row model, Property 12**
  - Files: `web/src/lib/submissions/client.ts`, `web/src/lib/submissions/client.test.ts`, `web/src/lib/workspace/submission-rows.ts` (new), `web/src/lib/workspace/submission-rows.test.ts` (new), `web/src/lib/workspace/submission-rows.property.test.ts` (new).
  - Red: `loadSubmissionHistory(cursor, { problem })` sends `problem=` only when given, and existing calls keep their query. `submissionRow` gives the mode label, verdict label (or lifecycle status), counts only when both `passed` and `total` exist, and time `finished_at ?? created_at`. Property 12 covers the same rules over generated items.
  - Green: add the option and the row model.
  - Check: `npm --prefix web run test -- submission`, then `npm --prefix web run check`.
  - _Requirements: 11.2, 28.3, 2.1_

- [ ] 19. **T17 Efficiency view model and Property 13**
  - Files: `web/src/lib/workspace/efficiency-view.ts` (new), `web/src/lib/workspace/efficiency-view.test.ts` (new), `web/src/lib/workspace/efficiency-view.property.test.ts` (new).
  - Red: the three empty-state sentences from the requirements; `formatNs` boundaries (999 ns, 1 µs, 1 ms, 1 s); `fact` present only after a `complexity` event; `matches` only when class equals reference. Property 13: points match `bench_point` events; no output contains "optimal".
  - Green: implement `efficiencyModel` and `formatNs`.
  - Check: `npm --prefix web run test -- efficiency-view`, then `npm --prefix web run check`.
  - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5, 19.6, 19.7, 2.3_

- [ ] 20. **T18 Ghost card model and Property 14**
  - Files: `web/src/lib/workspace/ghost-card.ts` (new), `web/src/lib/workspace/ghost-card.test.ts` (new), `web/src/lib/workspace/ghost-card.property.test.ts` (new).
  - Red: states sleeping, searching, found and not_found, with the sentences from the design. Run mode never changes state. Property 14: `found` only after a `ghost` event, `not_found` only after a terminal following `ghost_hunting`, and no text contains "smallest possible".
  - Green: implement `ghostCardModel`.
  - Check: `npm --prefix web run test -- ghost-card`, then `npm --prefix web run check`.
  - _Requirements: 20.1, 20.2, 20.4, 20.5, 20.6_

- [ ] 21. **T19 Familiar still model and Property 15**
  - Files: `web/src/lib/familiar/familiar-still.ts` (new), `web/src/lib/familiar/familiar-still.test.ts` (new), `web/src/lib/familiar/familiar-still.property.test.ts` (new).
  - Red: neutral body when no `familiar` event exists; the mood still with its `srcset` after a `familiar` event; `restarted` returns to neutral. Property 15: the result depends only on the stream state, with no other input in the signature.
  - Green: implement `familiarStill`.
  - Check: `npm --prefix web run test -- familiar-still`, then `npm --prefix web run check`.
  - _Requirements: 22.1, 22.2, 22.3, 2.3_

- [ ] 22. **T20 Complexity meter model and Property 17**
  - Files: `web/src/lib/familiar/complexity-meter.ts` (new), `web/src/lib/familiar/complexity-meter.test.ts` (new), `web/src/lib/familiar/complexity-meter.property.test.ts` (new).
  - Red: `oNotation('n^2') === 'O(n²)'`, and `'log n'` gives `O(log n)`. Empty model with "Not measured yet" when no fact. Hollow marker only at low confidence. An unknown class gives the empty model. Property 17 over the class order. The function takes no guess input.
  - Green: implement `CLASS_ORDER`, `meterModel` and `oNotation`.
  - Check: `npm --prefix web run test -- complexity-meter`, then `npm --prefix web run check`.
  - _Requirements: 24.1, 24.2, 24.3, 24.4, 24.5, 24.6, 2.3_

- [ ] 23. **T21 Live announcements and Property 19**
  - Files: `web/src/lib/workspace/announce.ts` (new), `web/src/lib/workspace/announce.test.ts` (new), `web/src/lib/workspace/announce.property.test.ts` (new).
  - Red: each phase gives its sentence ("Run started.", "Queued.", "Preparing.", "Running tests.", "Judging.", "Restarted, attempt n.", "Finished: {outcome}.", "Counterexample found."). Property 19: two snapshots that agree on phase, stage, attempt, terminal, ghost and failure text give the same string.
  - Green: implement `announcement`.
  - Check: `npm --prefix web run test -- announce`, then `npm --prefix web run check`.
  - _Requirements: 27.3, 27.4_

- [ ] 24. **T22 Session snapshot fields and `reload`**
  - Files: `web/src/lib/workspace/run-session.ts`, `web/src/lib/workspace/run-session.test.ts`.
  - Red: a failed POST sets `errorStatus` and `retryAfterSeconds` from `ApiRequestError`. `reload(runId)` calls `fetchRun` only and never starts a run (spy on the start path). Existing tests in `run-session.test.ts` and `run-session.axum.test.ts` stay unchanged.
  - Green: add the optional fields and the method.
  - Check: `npm --prefix web run test -- run-session`, then `npm --prefix web run check`.
  - _Requirements: 17.1, 17.2, 17.3, 17.4_

- [ ] 25. **T23 Reconnect signal**
  - Files: `web/src/lib/runs/stream.ts`, `web/src/lib/runs/stream.test.ts`, `web/src/lib/workspace/run-session.ts`.
  - Red: the stream reports `reconnecting` true while it retries and false after it reconnects. Record in the report how `watchRun` reports a malformed single event (design risk), and do not change that behaviour.
  - Green: add a small callback. If the change is more than a small edit, log the gap in the blockers file and omit the reconnect line (Requirement 17.5).
  - Check: `npm --prefix web run test -- stream run-session`, then `npm --prefix web run check`.
  - _Requirements: 17.5, 2.7_

- [ ] 26. **T24 Contract property for malformed data (Property 20)**
  - Files: `web/src/lib/workspace/contract.property.test.ts` (new).
  - Red: Property 20. Any event envelope, hint body, submissions body or ghost payload that breaks its contract (wrong type, out-of-range number, hidden test with a detail field, rung mismatch, oversized text) makes the parser throw `ContractError`, and no partial value reaches the view model.
  - Green: fix only the parser that a property shows letting data through.
  - Check: `npm --prefix web run test -- contract.property`, then `npm --prefix web run check`.
  - _Requirements: 2.7, 20.8_

- [ ] 27. **T25 Mood-still derivatives and SVG repoint**
  - Files: `web/static/art/familiar/moods/familiar-{1-furious,2-angry,3-uneasy,4-pleased,5-laughing}-256.webp` and `-512.webp` (new, resized from the approved `familiar-{n}-{name}.webp` only), `web/static/familiar/jack-o-lantern.svg` (five `<image>` hrefs point to `-256`), `web/src/lib/familiar/moods-assets.test.ts` (new).
  - Red: the asset test reads each WebP header and asserts 256 and 512 pixel sizes, and that the SVG points at the `-256` files. It fails before the files exist.
  - Green: resize with an installed tool (for example ImageMagick or cwebp). Do not repaint or generate art. If no tool exists, log the blocker and stop. If an existing Mascot test pins the old file names, change it with `// test-change: FAM-1`.
  - Check: `npm --prefix web run test -- moods-assets`, then `npm --prefix web run build`.
  - _Requirements: 26.1, 26.4, 22.2_

- [ ] 28. **T26 CONDITIONAL (only if H02 approves Requirement 28): Rust `problem` query parameter**
  - Files: `crates/server/src/submissions/handler.rs` (`HistoryQuery` gains `problem: Option<String>`, with unit tests in the same module).
  - Red: unit tests accept a valid catalogue slug; an invalid slug gives 400 `invalid_request` with "problem must be a catalogue slug."; a proptest over arbitrary strings for the slug rule. The existing test that asserts "Use only limit and before query parameters, each at most once." changes in the same edit with `// test-change: <ID>`. Use the `docs/requirements.md` ID that covers submission history (grep the file). If none fits, log it and stop for H02.
  - Green: reuse the existing slug validator. Do not write a new regex.
  - Check: `CARGO_BUILD_JOBS=4 cargo test -p counterspell-server --all-features --locked submissions`, then the Rust gate.
  - Rust lesson: explain how `Option<String>` in a query struct means the parameter is optional, and why validation happens before the database call.
  - _Requirements: 28.1, 28.2, 28.3, 28.5_

- [ ] 29. **T27 CONDITIONAL (only if H02 approves Requirement 28): SQL filter and `pg_` tests**
  - Files: `crates/server/src/submissions/` (the history read function), `crates/server/tests/pg_submissions_history.rs` (new).
  - Red: `pg_` tests with two users and three slugs over more than one page. A filtered request returns only the caller's rows for that slug, newest first. Another user's rows never appear. A request without `problem` returns the same body as before.
  - Green: add `AND ($n::text IS NULL OR s.problem_slug = $n)` after the owner predicate, so ownership is applied first and the cursor order stays `created_at desc, id desc`.
  - Check: `CARGO_BUILD_JOBS=4 cargo test -p counterspell-server --all-features --locked -- --ignored pg_submissions_history`, then the Rust gate.
  - Rust lesson: explain why the owner check comes before the slug filter, and what a `$n::text IS NULL` guard does in SQL.
  - _Requirements: 28.1, 28.3, 28.4, 28.5_

---

### Wave B: extensions of spec-1 shared modules (start after H01)

- [ ] 30. **T28 Verdict icons next to the candle icons**
  - Files: `web/src/lib/grimoire/VerdictIcon.svelte` (new), `web/src/lib/grimoire/verdict-icon.ts` (new), `web/src/lib/grimoire/VerdictIcon.test.ts` (new). Put it beside spec-1 `CandleStatusIcon.svelte`; if that file moved to `web/src/lib/shared/` on `main`, follow it.
  - Red: `verdictIcon(kind)` gives the accessible name for pass, fail, running, queued, ghost and stopped. Shapes: check, cross, dot in ring, ring, wraith silhouette, square. Decorative when the label is visible text next to it.
  - Green: add inline SVG with the Steel Night tokens from the design table.
  - Check: `npm --prefix web run test -- VerdictIcon`, then `npm --prefix web run check`.
  - _Requirements: 4.6, 27.5_

- [ ] 31. **T29 Contrast rows for the workspace**
  - Files: `web/src/lib/design/contrast.test.ts` (extend spec-1 T69).
  - Red: rows from the design "Contrast tokens" table (pipeline labels, verdict tags, rail speech bubble 14.96, ghost card text 6.66, meter markers, primary button, focus ring). Each text pair ≥ 4.5 and each control boundary ≥ 3. A tag pair that fails falls back to the `--raised` background, which the test decides.
  - Green: add the rows and the fallback only if a pair fails.
  - Check: `npm --prefix web run test -- contrast`, then `npm --prefix web run check`.
  - _Requirements: 4.2, 4.3, 4.4, 4.5_

- [ ] 32. **T30 Live reaction decision and Property 16**
  - Files: `web/src/lib/familiar/seen-result.ts` (extend spec-1 T26–T27), `web/src/lib/familiar/seen-result.test.ts`, `web/src/lib/familiar/seen-result.property.test.ts` (extend spec-1 T27).
  - Red: `decideLiveReaction(marker, result)` reacts only when the result is live and its run id differs from the marker; it never reacts on a non-live result. `reactionKind({verdict, mood, errored})` gives crack, laugh, pulse or glower as in the design. Property 16 over any sequence of results from any stored marker.
  - Green: add the two pure functions. Existing spec-1 tests stay unchanged.
  - Check: `npm --prefix web run test -- seen-result`, then `npm --prefix web run check`.
  - _Requirements: 22.5, 22.6, 22.7, 22.8, 20.9_

- [ ] 33. **T31 Loop budget and Property 18**
  - Files: `web/src/lib/motion/loop-budget.ts` (new, next to spec-1 `motion-core.ts`), `web/src/lib/motion/loop-budget.test.ts` (new), `web/src/lib/motion/loop-budget.property.test.ts` (new).
  - Red: examples for `activeLoops`. Property 18: at most one scene group and three other groups; `wraith` only while searching; `familiar-bob` only when not muted; empty list when `loopsRunning` is false.
  - Green: implement `LOOP_BUDGET` and `activeLoops` using spec-1 `loopsRunning`.
  - Check: `npm --prefix web run test -- loop-budget`, then `npm --prefix web run check`.
  - _Requirements: 25.1, 25.3, 25.4, 22.4_

- [ ] 34. **T32 `SceneStage` `foot` variant with `still` and `fogDrift`**
  - Files: `web/src/lib/scene/SceneStage.svelte` (extend spec-1 T18–T22), `web/src/lib/scene/SceneStage.test.ts`.
  - Red: `foot` renders only sky, graves, fog-mid and fog-near, anchored to the bottom and covering by width. `still` renders the reduced-motion composition with all animation off. `fogDrift` leaves only the two fog layers animating. A failing image hides only that layer.
  - Green: add the variant and props. Do not change the existing variants.
  - Check: `npm --prefix web run test -- SceneStage`, then `npm --prefix web run build`.
  - _Requirements: 9.1, 9.5, 25.2, 26.3_

- [ ] 35. **T33 `SceneStage` `rail` variant with `anchorX`**
  - Files: `web/src/lib/scene/SceneStage.svelte`, `web/src/lib/scene/SceneStage.test.ts`, `web/src/lib/scene/scene-stage.css` (spec-1).
  - Red: `rail` has height 100%, `aspect-ratio: 16/9`, a left offset of `-anchorX%`, and a bottom mask into the surface. Default bats are one near (`a`) and one distant. Bats B and C are not rendered by default.
  - Green: add the variant, the mask and the `anchorX` prop (start at 0; tune later in T61).
  - Check: `npm --prefix web run test -- SceneStage`, then `npm --prefix web run build`.
  - _Requirements: 21.1, 21.2, 21.3, 21.5_

---

### Wave C: components (after H01; each mounts into the shell)

- [ ] 36. **T34 Loading, not-found and error states for the page**
  - Files: `web/src/lib/workspace/WorkspaceSkeleton.svelte` (new), `web/src/lib/workspace/WorkspaceError.svelte` (new), both with tests, `web/src/lib/workspace/ProblemWorkspace.svelte`, `web/src/lib/workspace/ProblemWorkspace.test.ts`.
  - Red: pending shows Skeleton boxes in the toolbar, pane, editor and rail. 404 shows "This spell is not in the Grimoire." with a link to `/problems`. A network or contract failure shows plain text and "Try again", which calls both loaders again. The slug-change abort test stays unchanged.
  - Green: add the two components and the 404 branch (`ApiRequestError.status === 404`).
  - Check: `npm --prefix web run test -- ProblemWorkspace`, then `npm --prefix web run build`.
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [ ] 37. **T35 Shell grid and CSS breakpoints**
  - Files: `web/src/lib/workspace/WorkspaceShell.svelte` (markup and CSS only, script untouched), `web/src/lib/workspace/WorkspaceShell.test.ts`, `web/src/lib/workspace/workspace-css.test.ts`.
  - Red: at 1440 × 900 the grid is 420 px, the editor, then 300 px, with no page scroll and columns scrolling inside themselves. Below 1024 the rail moves below the editor. The mobile layout is one column with 16 px padding. Old panels render inside the new columns, and no effect moves.
  - Green: replace the markup with the three column containers, keeping the old panels inside them.
  - Check: `npm --prefix web run test -- WorkspaceShell workspace-css`, then `npm --prefix web run build`.
  - _Requirements: 5.1, 5.2, 6.1, 6.2, 6.3, 6.5, 6.6_

- [ ] 38. **T36 Remove the tablet drawers**
  - Files: `web/src/lib/workspace/WorkspaceShell.svelte`, `web/src/lib/workspace/WorkspaceShell.test.ts`.
  - Red: no drawer toggle exists, and panels stay visible at tablet width. Drawer tests change in the same edit with `// test-change: IDE-5` and a one-line reason in the report. If the guard hook blocks the edit, log it and leave the drawer code until Brighton decides.
  - Green: remove the drawer markup and state that only the drawers used.
  - Check: `npm --prefix web run test -- WorkspaceShell`, then `npm --prefix web run build`.
  - _Requirements: 6.2, 6.5_

- [ ] 39. **T37 Workspace toolbar with run gate**
  - Files: `web/src/lib/workspace/WorkspaceToolbar.svelte` (new), `web/src/lib/workspace/WorkspaceToolbar.test.ts` (new), `web/src/lib/workspace/RunControls.svelte` (restyle), `web/src/lib/workspace/WorkspaceShell.svelte` (wire the gate).
  - Red: breadcrumb "Grimoire › track › title" with the link to `/problems`; only offered languages; `aria-keyshortcuts` on both buttons; each gate reason disables the buttons and shows its text; Ctrl+Enter and Ctrl+Shift+Enter are ignored while disabled. Submit uses `--accent-candle` with `--bg` text.
  - Green: build the toolbar from props and wire it to `runGate`.
  - Check: `npm --prefix web run test -- WorkspaceToolbar RunControls`, then `npm --prefix web run build`.
  - Rust lesson: not applicable (web only).
  - _Requirements: 12.1, 12.2, 12.4, 12.5, 12.6, 12.7, 12.8, 4.4, 7.5_

- [ ] 40. **T38 Problem pane tabs and Spell tab**
  - Files: `web/src/lib/workspace/ProblemPane.svelte` (new), `web/src/lib/workspace/SpellTab.svelte` (new), both with tests.
  - Red: Bits UI `Tabs` with Spell, Hints and Submissions. Spell is selected on load. Arrow keys and Home and End move between tabs, with one tab stop per list. The title, difficulty chip (text plus shape), concept chips, statement blocks, samples as `fn(args) → expected`, and a single Constraints heading. A statement containing `<img src=x onerror=…>` renders as text and creates no element.
  - Green: compose the tabs and move the statement rendering from `ProblemPanel.svelte` into `SpellTab`, keeping `statement.ts`.
  - Check: `npm --prefix web run test -- ProblemPane SpellTab`, then `npm --prefix web run build`.
  - _Requirements: 5.3, 8.1, 8.2, 8.3, 8.4, 8.7, 4.8, 27.1, 3.2_

- [ ] 41. **T39 Art band**
  - Files: `web/src/lib/workspace/ArtBand.svelte` (new), `web/src/lib/workspace/ArtBand.test.ts` (new).
  - Red: the `foot` SceneStage and the neutral pumpkin image (`width`, `height`, `alt=""`, lazy, `aria-hidden`). The "Reveal a hint" button is disabled with the description "Run or submit once to unlock hints" until a finished run exists. Clicking it selects the Hints tab and requests rung 1. An image error keeps the button usable.
  - Green: implement the band with a top mask into the opaque pane.
  - Check: `npm --prefix web run test -- ArtBand`, then `npm --prefix web run build`.
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 26.3, 26.4_

- [ ] 42. **T40 Hints tab and the shell ladder flow**
  - Files: `web/src/lib/workspace/HintsTab.svelte` (new), `web/src/lib/workspace/HintsTab.test.ts` (new), `web/src/lib/workspace/WorkspaceShell.svelte` (replace the ladder effect).
  - Red: locked state with no request; a finished run loads its revealed rungs once; pending shows a Skeleton line and disables the next control; a failure shows "This hint could not be loaded. Try again." and keeps earlier rungs; `next_rung` null shows "Every hint for this spell is revealed."; 401 shows a sign-in link to `/login?next=/problems/{slug}`; text renders as plain text.
  - Green: wire the tab to `hint-ladder.ts` and `api/hints.ts`.
  - Check: `npm --prefix web run test -- HintsTab`, then `npm --prefix web run build`.
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8_

- [ ] 43. **T41 Submissions tab**
  - Files: `web/src/lib/workspace/SubmissionsTab.svelte` (new), `web/src/lib/workspace/SubmissionsTab.test.ts` (new).
  - Red: the request includes `problem=` when `filterSupported` is true, and shows only the link to `/dashboard/submissions` with no request when false. Skeleton rows; the empty state "No submissions for this spell yet. Run your code to start a history." with the sleeping pumpkin; an error with "Try again"; 401 sign-in link; "Load older" uses `before=`; a changed `refreshKey` reloads on the next display.
  - Green: implement the tab. Set `filterSupported` to true only after T26–T27 land.
  - Check: `npm --prefix web run test -- SubmissionsTab`, then `npm --prefix web run build`.
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 11.9_

- [ ] 44. **T42 Editor column, editor skeleton and editor failure**
  - Files: `web/src/lib/workspace/EditorColumn.svelte` (new), `web/src/lib/workspace/EditorSkeleton.svelte` (new), `web/src/lib/workspace/EditorPanel.svelte` (add `onready`, `onfailed` and `retryKey`), with tests for each.
  - Red: the skeleton shows until `onready` and does not move the layout. A failure shows "The editor could not load." in a `role="alert"` box with "Try again", which bumps `retryKey`. The draft in storage is unchanged after a failure (spy on the store). The save status text. The Ctrl+M description on the host.
  - Green: add the wrapper and the callbacks. Keep `draft-store.ts` and `editor-session.ts` outside the Monaco wrapper.
  - Check: `npm --prefix web run test -- EditorColumn EditorPanel`, then `npm --prefix web run build`.
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 27.4, 27.6_

- [ ] 45. **T43 Run pipeline component**
  - Files: `web/src/lib/workspace/RunPipeline.svelte` (new), `web/src/lib/workspace/RunPipeline.test.ts` (new).
  - Red: four steps, each with an icon and label. The active dot pulses only when motion is allowed, and is static under reduced motion. The duration shows only when finished. The reconnect line shows only while reconnecting. A stopped step shows the stop icon.
  - Green: render `pipelineModel` output.
  - Check: `npm --prefix web run test -- RunPipeline`, then `npm --prefix web run build`.
  - _Requirements: 14.1, 14.7, 14.9, 14.10, 17.5, 25.4_

- [ ] 46. **T44 Results tabs and test rows**
  - Files: `web/src/lib/workspace/ResultsTabs.svelte` (new), `web/src/lib/workspace/TestResultsTab.svelte` (new), both with tests.
  - Red: WAI-ARIA tabs with Test results selected on load. Rows show the verdict word (PASSED, FAILED, RUNNING, QUEUED) with an icon, the time in JetBrains Mono, and a Skeleton bar for running rows (static under reduced motion). Failed sample rows are expanded. Hidden rows show no output. The empty state "No run yet. Run samples or submit to see results here." The "Previous run" label.
  - Green: compose `resultRows` output into the tab.
  - Check: `npm --prefix web run test -- ResultsTabs TestResultsTab`, then `npm --prefix web run build`.
  - _Requirements: 15.1, 15.2, 15.3, 15.6, 15.7, 15.9, 16.2, 27.1_

- [ ] 47. **T45 Outcome strip and "Run again"**
  - Files: `web/src/lib/workspace/TestResultsTab.svelte`, `web/src/lib/workspace/TestResultsTab.test.ts`, `web/src/lib/workspace/ResultsTabs.svelte`.
  - Red: the outcome heading, passed line and failing ordinals come from `outcomeModel`. "Run again" resends the same mode and language with the current editor source. The retries-exhausted error reads "Internal error (not a wrong answer)" with no wrong-answer icon. A compile error selects the Console tab.
  - Green: render the outcome strip above the rows and wire "Run again".
  - Check: `npm --prefix web run test -- TestResultsTab ResultsTabs`, then `npm --prefix web run build`.
  - _Requirements: 16.1, 16.4, 16.5, 16.7, 16.8, 27.3_

- [ ] 48. **T46 Console and Efficiency tabs**
  - Files: `web/src/lib/workspace/ConsolePanel.svelte` (kept, restyled), `web/src/lib/workspace/ConsolePanel.test.ts`, `web/src/lib/workspace/EfficiencyTab.svelte` (new), `web/src/lib/workspace/EfficiencyTab.test.ts` (new), `web/src/lib/workspace/ResultsTabs.svelte`.
  - Red: the Console count badge as text; "No console output for this run" when empty; a truncation note at the display cap. Efficiency shows each of the states from `efficiencyModel`, the table as the text alternative for the SVG chart, "Looks O(…)" with confidence and the reference line, and "Matches reference complexity" for the top result. The word "optimal" is never shown.
  - Green: wire both tabs.
  - Check: `npm --prefix web run test -- ConsolePanel EfficiencyTab`, then `npm --prefix web run build`.
  - _Requirements: 18.1, 18.2, 18.3, 18.4, 19.1, 19.2, 19.3, 19.4, 19.5, 19.6, 19.7_

- [ ] 49. **T47 Request failure states in the editor column**
  - Files: `web/src/lib/workspace/EditorColumn.svelte`, `web/src/lib/workspace/EditorColumn.test.ts`, `web/src/lib/workspace/WorkspaceShell.svelte` (wire `session.reload`).
  - Red: a network failure shows the safe message and "Try again", which resends with the current source. A 429 shows "Too many runs. Try again in {s} s." and enables "Try again" only after the wait (fake timers; 30 s fallback stated as "about 30 s"). A 401 shows the sign-in link. "The result could not be loaded." with "Reload result" calls `session.reload` and never starts a run. All failure boxes use `role="alert"`. Drafts are unchanged.
  - Green: wire the failures from the session snapshot.
  - Check: `npm --prefix web run test -- EditorColumn`, then `npm --prefix web run build`.
  - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.6, 27.4_

- [ ] 50. **T48 Ghost Engine card and Ghost hunt tab**
  - Files: `web/src/lib/workspace/GhostEngineCard.svelte` (new), `web/src/lib/workspace/GhostHuntTab.svelte` (new), both with tests. Reuses `GhostPanel.svelte`, `AutopsyCard.svelte` and `shrink-playback.ts`.
  - Red: the four card states and their sentences from `ghost-card.ts`. The wraith float runs only while searching and only when the motion controller allows it. "Counterexample found" opens the Ghost hunt tab. "Run with this input" posts a ghost run with the stored input. A malformed ghost shows "The ghost result was malformed and is not shown." and no ghost values. The text never says "smallest possible". The reveal plays once per ghost, and not under reduced motion.
  - Green: compose the card and tab from `ghost-card.ts` and existing panels.
  - Check: `npm --prefix web run test -- GhostEngineCard GhostHuntTab`, then `npm --prefix web run build`.
  - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 20.8, 20.9_

- [ ] 51. **T49 Rail scene and Familiar panel**
  - Files: `web/src/lib/familiar/FamiliarRail.svelte` (new), `web/src/lib/familiar/RailScene.svelte` (new), both with tests. `Familiar.svelte` stays until T56.
  - Red: the rail scene uses `SceneStage variant="rail"` with the mask. The panel has the heading, Mute and Hide with names and `aria-pressed`, the description "Judges your measured runtime, not your style.", and the existing "How does it judge me?" disclosure. A scene image failure keeps the placeholder colour and the controls. No `<video>`.
  - Green: compose the rail from these components.
  - Check: `npm --prefix web run test -- FamiliarRail RailScene`, then `npm --prefix web run build`.
  - _Requirements: 21.1, 21.2, 21.3, 21.4, 21.5, 23.7, 23.9, 26.2_

- [ ] 52. **T50 Familiar still, idle bob and hidden state**
  - Files: `web/src/lib/familiar/RailFamiliar.svelte` (new), `web/src/lib/familiar/RailFamiliar.test.ts` (new). Reuses `familiar/mascot/` and `familiar-still.ts`.
  - Red: the neutral still before any mood. The mood still after a `familiar` event, crossfading over 300 ms. `restarted` returns to neutral. The bob is 5 s and at most 4 px, with `data-motion` set. Under reduced motion there is no bob and the still is static. Hidden shows a 44 px "Show the Familiar" button. The `aria-live` line changes only on a new mood. The mascot mounts only after the atmosphere gate.
  - Green: implement the still switch and the bob.
  - Check: `npm --prefix web run test -- RailFamiliar`, then `npm --prefix web run build`.
  - _Requirements: 22.1, 22.2, 22.3, 22.4, 22.8, 22.9, 22.10, 23.8, 26.5_

- [ ] 53. **T51 Reaction wiring in the shell**
  - Files: `web/src/lib/workspace/WorkspaceShell.svelte` (one `$effect` for the decision), `web/src/lib/familiar/RailFamiliar.svelte` (reaction classes), `web/src/lib/familiar/RailFamiliar.test.ts`.
  - Red: one reaction per live terminal result. A replayed or reloaded run never reacts. The marker is written with spec-1 `localStorageMarkerStore` when the reaction starts, using the `anon` key when signed out. Muted or reduced motion shows the still and the text badge, and still writes the marker. Crack, laugh, pulse and glower durations fall within 800–1200 ms (assert the constants).
  - Green: add the effect and the reaction classes.
  - Check: `npm --prefix web run test -- RailFamiliar WorkspaceShell`, then `npm --prefix web run build`.
  - _Requirements: 22.5, 22.6, 22.7, 22.8, 20.9, 30.3_

- [ ] 54. **T52 Speech bubble states and controls in the rail**
  - Files: `web/src/lib/familiar/FamiliarRail.svelte`, `web/src/lib/familiar/FamiliarRail.test.ts`, `web/src/lib/workspace/WorkspaceShell.svelte` (speech effect kept).
  - Red: the invitation "Run your code and I'll judge how it scales." with no label before a finished run. A Skeleton line while in flight. The "AI hint" or "Measured summary" label. The fixed unavailable line on failure. The bubble stays inside the scene box. Mute and Hide save only the changed field when signed in, and keep the choice locally when signed out or when the save fails.
  - Green: wire the states and the prefs callback.
  - Check: `npm --prefix web run test -- FamiliarRail`, then `npm --prefix web run build`.
  - _Requirements: 23.1, 23.2, 23.3, 23.4, 23.5, 23.6, 23.7_

- [ ] 55. **T53 Complexity meter and guess line**
  - Files: `web/src/lib/familiar/ComplexityMeter.svelte` (new), `web/src/lib/familiar/ComplexityMeter.test.ts` (new), `web/src/lib/familiar/FamiliarRail.svelte`.
  - Red: "Not measured yet" with an empty track when no fact. The measured marker is a filled circle, and hollow with "low confidence" text at low confidence. The reference is a triangle tick. Both have text labels. The guess line reads "Guess from reading your code: …" and changing it does not move the markers.
  - Green: render `meterModel` output and place the existing `GuessBubble` as a labelled line.
  - Check: `npm --prefix web run test -- ComplexityMeter FamiliarRail`, then `npm --prefix web run build`.
  - _Requirements: 24.1, 24.2, 24.3, 24.4, 24.5, 24.6_

- [ ] 56. **T54 Mobile run bar and tablet and mobile layout**
  - Files: `web/src/lib/workspace/MobileRunBar.svelte` (new), `web/src/lib/workspace/MobileRunBar.test.ts` (new), `web/src/lib/workspace/WorkspaceShell.svelte` (CSS), `web/src/lib/workspace/workspace-css.test.ts`.
  - Red: below 768 px the bar is fixed to the bottom with `padding-bottom: max(12px, env(safe-area-inset-bottom))`, and its targets are at least 44 × 44 px. The toolbar Run and Submit are hidden there. At tablet width the rail sits below the editor with a 180 px scene. The CSS has no horizontal page overflow at 390 px.
  - Green: add the bar and the media queries.
  - Check: `npm --prefix web run test -- MobileRunBar workspace-css`, then `npm --prefix web run build`.
  - _Requirements: 6.3, 6.4, 6.6_

- [ ] 57. **T55 Retire the old layout and motion modules**
  - Files: `web/src/lib/workspace/layout-mode.svelte.ts` and `web/src/lib/workspace/reduced-motion.svelte.ts` (delete only when nothing imports them), and their tests moved to `viewport.test.ts` and the motion usage tests.
  - Red: the moved tests fail against the new modules, then pass. Any edit to an old test carries `// test-change: IDE-5` with a reason in the report.
  - Green: delete the old files once the imports are gone.
  - Check: `npm --prefix web run test`, then `npm --prefix web run check`.
  - _Requirements: 6.5, 25.3_

- [ ] 58. **T56 Retire the old panels and the old Familiar component**
  - Files: `web/src/lib/workspace/ProblemPanel.svelte`, `HintPanel.svelte`, `TestPanel.svelte`, `web/src/lib/familiar/Familiar.svelte` (each deleted only when nothing imports it). Their tests move to the replacement components.
  - Red: the moved tests fail against the replacements, then pass. Any edit to an old test carries a `test-change:` marker with the requirement ID from `docs/requirements.md` and a reason.
  - Green: delete the old files once the imports are gone.
  - Check: `npm --prefix web run test`, then `npm --prefix web run check`.
  - _Requirements: 30.1, 5.4_

---

### Wave D: verification and sign-off

- [ ] 59. **T57 Reduced motion and loop pausing (component pass)**
  - Files: `web/src/lib/workspace/reduced-motion.workspace.test.ts` (new).
  - Red: with `matchMedia` reporting reduced motion, every loop root has `data-motion="off"`, no reaction class is added, and the pipeline dot has no pulse class. With `document.hidden` true or the observer reporting off-screen, `data-motion="off"`. The rendered workspace output contains no `<video>`, `.webm` or `.mp4`.
  - Green: fix any loop that still runs.
  - Check: `npm --prefix web run test -- reduced-motion.workspace`, then `npm --prefix web run check`.
  - _Requirements: 25.3, 25.4, 30.3_

- [ ] 60. **T58 Source guard and CSS motion guard for the workspace**
  - Files: the spec-1 source guard (T67) and CSS motion guard (T68) test files, as they are on `main`, extended to `web/src/lib/{workspace,editor,familiar,scene,motion}` and `web/src/routes/problems/[slug]`.
  - Red: the guard fails on raw hex colours other than `#0d1214` and `rgb(190 208 245)`, `{@html`, `<video`, `.webm`, `.mp4`, GSAP imports outside `familiar/mascot/timelines.ts`, `font-wordmark` outside the shell, mockup strings (`calm_gaps`, `The Calm Gaps`, `Two passes in`, `1.4 s`, `Running tests (2 of 3)`, `O(1) space`, `optimal`) outside test files, production imports of `__fixtures__`, and `AnimatedJacko` or `AnimatedArt` imports. The CSS guard checks keyframe properties, bob ≤ 4 px at 5 s, fog ≥ 12 s, and `will-change` only on animated selectors.
  - Green: fix each violation the scan finds in the workspace code.
  - Check: `npm --prefix web run test -- page-source css-motion`, then `npm --prefix web run check`.
  - _Requirements: 2.5, 3.1, 4.1, 22.10, 25.5, 25.6, 26.2, 30.4_

- [ ] 61. **T59 Playwright workspace spec and axe states**
  - Files: `web/e2e/workspace.spec.js` (new), `web/e2e/a11y.spec.js` (add workspace states; keep the existing cases).
  - Red: the statement is readable while Monaco's request is delayed (route interception). The keyboard path runs Toolbar, pane, editor (Ctrl+M), pipeline, results and rail. No horizontal scroll at 390, 1024 and 1440 (`scrollWidth ≤ innerWidth`). No page scroll at 1440 × 900. The mobile run bar is visible at 390. Reduced motion leaves no running animation under `.scene` (`document.getAnimations()`). Axe runs in loading, ready, running, finished (wrong answer) and error states at 1440 and 390.
  - Green: fix what the specs expose.
  - Check: `npm --prefix web run e2e -- workspace a11y`, plus `npm --prefix web run e2e -- workspace-motion workspace-perf`. If the local dev stack is not running, log the blocker, leave this task unticked, and say so in the report.
  - _Requirements: 27.1, 27.2, 27.3, 27.4, 27.5, 6.6, 30.5_

- [ ] 62. **T60 Full gates**
  - Files: fixes only where a gate fails, each in its own small edit.
  - Red: run the gates in order and record the output.
  - Green: fix each failure in its own edit.
  - Check: `df -h .` and `du -sh target`, then `npm --prefix web run check`, `npm --prefix web run build`, `npm --prefix web run test`. If Rust changed (T26–T27), also run the three Rust commands and the `pg_submissions_history` tests.
  - _Requirements: 30.5, 30.7_

- [ ] 63. **T61 Final visual verification (Opus model)**
  - Files: `docs/design-refs/workspace-v3/evidence/` (screenshots, new), `.kiro/specs/workspace-v3/final-evidence.md` (new).
  - Steps: start the local dev stack and capture the workspace at 1440 × 900, 1024 px wide and 390 px wide, plus a reduced-motion capture at 1440 × 900. Save under `evidence/`. Compare each with `docs/design-refs/workspace-v3/refs/workspace-v3.png`.
  - Write `final-evidence.md` with the commands run and their results, each screenshot path, and every intentional difference: real data in every cell, no "O(1) space" line, Geist titles, neutral difficulty chip (not green Easy), orange pumpkin still in the art band (not the carved face), rail crop and any mirroring as tuned, the speech invitation before a run, "Running tests (n done)" on Submit, duration only after finish, Creepster on the wordmark only. List each defect with its requirement number.
  - If the stack cannot run, write the blocker and the reason in `final-evidence.md` and leave this task unticked.
  - _Requirements: 30.6, 3.1, 27.1_

---

## Deferred (not tasks; after 5 Dec 2026)

- Draggable column dividers and persisted panel sizes.
- The full mobile tabbed workspace (Spell, Code, Results and Hints tabs).
- Persisted filters.
- The atmospheric-animations on/off setting.

Out of scope in this spec (Requirement 29): space-complexity measurement, AI hint requests from the Hints tab, and any video file.

---

## Task Dependency Graph

Waves run in order. Inside a wave, tasks run in the order written. H01 and H02 are Brighton's, and no agent ticks them.

```json
{
  "waves": [
    { "id": 0, "label": "Wave 0 (Brighton decisions)", "tasks": ["1", "2"] },
    { "id": 1, "label": "Wave A (pure models, no spec-1 import)", "tasks": ["3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23", "24", "25", "26", "27"] },
    { "id": 2, "label": "Wave A conditional (only if H02 approves Requirement 28)", "tasks": ["28", "29"] },
    { "id": 3, "label": "Wave B (after H01)", "tasks": ["30", "31", "32", "33", "34", "35"] },
    { "id": 4, "label": "Wave C (after H01)", "tasks": ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46", "47", "48", "49", "50", "51", "52", "53", "54", "55", "56", "57", "58"] },
    { "id": 5, "label": "Wave D (verification; T61 is last)", "tasks": ["59", "60", "61", "62", "63"] }
  ]
}
```

```mermaid
flowchart LR
  H01[H01 spec-1 gate] --> B[Wave B: T28-T33]
  H02[H02 decisions] --> R28[T26-T27 if approved]
  A[Wave A: T01-T25 pure models] --> C
  B --> C[Wave C: T34-T56 components]
  R28 --> C
  C --> D[Wave D: T57-T60 guards and tests]
  D --> F[T61 Opus visual check]
```

---

## Notes on the final check

- T61 is the last task. Brighton's review, and any commit, push or merge, happen only after he says yes. None of them is a task in this file.
