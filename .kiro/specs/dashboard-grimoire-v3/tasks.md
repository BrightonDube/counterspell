# Implementation Plan: dashboard-grimoire-v3

## Overview

Implements `requirements.md` and `design.md` in this folder. Read both before any task. Source inputs: `docs/design-refs/dashboard-grimoire-v3/BRIEF.md`, `web/static/art/scene/ANIMATION-NOTES.md`, and the reference images in `docs/design-refs/dashboard-grimoire-v3/refs/`.

No task is ticked. A task is ticked only after its check command passes and its evidence is in the task report.

## Notes

- **Work in this checkout only.** No worktree, clone or scratch copy. One agent, one cargo command at a time. Use `CARGO_BUILD_JOBS=4`. Before a Rust task, run `pgrep -fa 'kiro-cli|spec-driver|kiro-implement|cargo|rustc'`. If something else is running, stop.
- **Strict TDD.** Write the smallest failing test first. Run it and confirm it fails for the expected reason. Write the minimum code to pass. Refactor while green. Each task lists its test files first.
- **Check commands.** Web tasks: `npm --prefix web run test` (add `-- <file>` to run one file while working), then `npm --prefix web run check`. Add `npm --prefix web run build` when a route, component or CSS file changes. Rust tasks: `cargo fmt --all -- --check`, `CARGO_BUILD_JOBS=4 cargo clippy --workspace --all-targets --all-features --locked -- -D warnings`, `CARGO_BUILD_JOBS=4 cargo test --workspace --all-features --locked`. Database tests are `pg_` tests marked `#[ignore]`. Run them with `CARGO_BUILD_JOBS=4 cargo test -p counterspell-server --all-features --locked -- --ignored pg_` against the throwaway local database. Never write a database URL or password into a file.
- **Property tests.** Use `fast-check` (added in the T10 task). Tag each property test `// Feature: dashboard-grimoire-v3, Property N: <text>`, with at least 100 runs.
- **Test integrity.** Never delete, skip or weaken a test to pass. If an existing whole-body assertion must change because of an additive field, change it in the same edit, add the marker `test-change: DSH-1` (dashboard) or `test-change: PRB-1` (catalogue), and say so in the report.
- **Rust lesson.** Every Rust task ends with a 3–5 line plain-English Rust lesson in the report.
- **Design skill.** Every UI task applies `.kiro/skills/impeccable/SKILL.md` and the relevant `reference/` files, within this spec's decisions.
- **Fonts and palette.** Use Geist for headings and text, JetBrains Mono for numbers and code, Creepster only for the wordmark, and Steel Night tokens from `web/src/app.css` only.
- **Forbidden.** No commit, branch change, push or deploy. Do not read `~/.config/counterspell/vault-pass`. Do not touch `infra/ansible/inventory/group_vars/counterspell/vault.yml`. Do not edit `requirements.md`, `design.md` or `.kiro/specs/dashboard-redesign/`. Do not implement `/problems/[slug]`.
- **Model.** Every task is sized for claude-haiku-5.5, except the final visual-verification task T72, which is for the Opus model.

Task status in this file is `[ ]` for every task. Tasks prefixed `HUMAN:` need Brighton. They are not done by an agent.

---

## Tasks

### Landing restore (done first)

Brighton's instruction, 2 Dec 2026. Commit 89054cde swapped the landing's transparent WebP overlays for AVIFs without alpha, so they render as black blocks. These three tasks restore the WebP layers and guard them with tests. They run before every other task.

- [x] **L01 Restore transparent WebP overlay layers in the landing Hero**
  - Files: `web/src/lib/landing/Hero.svelte`. Do not delete the AVIF files.
  - Far fog uses `/art/fx/fog-layer-cold.webp` with no AVIF `<source>`. Near layer uses `/art/fx/embers.webp` (400 x 300). Bats use `/art/fx/bat-swarm.webp` (1600 x 500). Compare with `git show 89054cde^:web/src/lib/landing/Hero.svelte` and keep every later change. The opaque poster may keep its AVIF source.
  - Check: `npm --prefix web run test -- landing/Hero`, then `npm --prefix web run check`.

- [x] **L02 Hero test asserts the transparent WebP layers**
  - Files: `web/src/lib/landing/Hero.test.ts`.
  - Assert the three WebP layers and their dimensions. Assert that no overlay layer (anything other than the opaque poster) uses an AVIF source.
  - Check: `npm --prefix web run test -- landing/Hero`.

- [x] **L03 Alpha regression test for overlay images**
  - Files: `web/src/lib/landing/overlay-alpha.test.ts` (new).
  - Read every overlay image referenced by `Hero.svelte` from `web/static`. Assert each is a WebP whose header declares alpha (VP8X alpha flag, or VP8L alpha bit).
  - Check: `npm --prefix web run test -- overlay-alpha`.

### Wave 0: decisions for Brighton (before implementation)

- [x] 1. **H01 HUMAN: answer the twelve open questions in `requirements.md`**
  - Brighton confirms or overrides each default. Record answers in `docs/kiro-log/dashboard-grimoire-v3-blockers.md`. Also decide whether to raise `LIST_CAP` (open question 10).
  - Until answered, every task uses the default written in `requirements.md` and `design.md`.
  - _Requirements: 1.1, 2.1, 9.2, 12.2_

- [x] 2. **H02 HUMAN: confirm three design defaults**
  - (a) Approve `fast-check` as a dev dependency (design open question 2), and say whether `THIRD-PARTY-NOTICES.md` lists dev tools.
  - (b) Create `.kiro/specs/dashboard-grimoire-v3/.config.kiro` (design open question 1). The agent does not create it.
  - (c) Confirm the bat flap may use `visibility` keyframes from the notes (design open question 3).
  - _Requirements: 23.1, 6.1_

---

### Wave 1: tokens, type scale and favicon

- [x] 3. **T01 Add the page type scale and focus classes**
  - Files: `web/src/lib/design/page-type.css` (new), `web/src/lib/design/page-type.test.ts` (new).
  - Red: the test reads the CSS file and asserts the classes `.type-page-title` (32/40, Geist 600), `.type-featured-title` (28/36), `.type-section` (18/26, 600), `.type-body` (15/24), `.type-supporting` (13/20), `.type-code` (14/22, JetBrains Mono), and `.focus-candle` (2px solid `var(--focus)`, offset 3px). It also asserts no raw hex colour.
  - Green: write the CSS only. Do not change `web/src/app.css` values.
  - Check: `npm --prefix web run test -- page-type`, then `npm --prefix web run check`.
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 4.1_

- [ ] 4. **T02 Skull favicon and manifest icons**
  - Files: `web/src/app.html`, `web/static/manifest.webmanifest`, `web/src/lib/shell/head-icons.test.ts` (new). Keep `web/static/favicon.ico` and `web/static/landing/moon.svg` in place.
  - Red: test that `app.html` links `08-skull-favicon-16.png`, `-32.png`, `-64.png` as `rel="icon"` with matching `sizes`, `-128.png` as `apple-touch-icon`, and `/favicon.ico` as fallback. Test that the manifest lists the 128, 256 and 512 PNGs with `type: image/png` and matching `sizes`. Test that every listed file exists under `web/static/art/scene/`.
  - Green: edit the head links and manifest. Remove only the moon SVG link from the head and manifest. Do not delete the file.
  - Check: `npm --prefix web run test -- head-icons`, then `npm --prefix web run build`.
  - Note: confirm `Caddyfile` already serves `web/build` with `img-src 'self'`, and record that the favicon needs no CSP change.
  - _Requirements: 21.1, 21.2, 21.3, 21.4_

---

### Wave 2: data and API extensions

Every server change is additive. Existing fields keep their names, types and meanings.

- [ ] 5. **T03 Server: add `solved.published_total` to the dashboard types and mapper**
  - Files: `crates/server/src/dashboard/types.rs`, `crates/server/src/dashboard/query.rs` (unit test module only).
  - Red: unit tests in `query.rs` assert the serialised response has `solved.published_total`, that it maps from the raw row, and that all existing `solved` keys are unchanged.
  - Green: add the field to `SolvedSummary` and to `RawDashboard`, and copy it in `build_response`. Do not change the SQL yet.
  - Check: `CARGO_BUILD_JOBS=4 cargo test -p counterspell-server --all-features --locked dashboard`, then the Rust gate.
  - Rust lesson: explain `#[serde(default)]` on a raw field, so an old row without the key deserialises safely.
  - _Requirements: 19.1, 19.6, 19.9_

- [ ] 6. **T04 Server: compute `published_total` in `DASHBOARD_SQL` (ownership-free, public count)**
  - Files: `crates/server/src/dashboard/query.rs`, `crates/server/tests/pg_dashboard_query.rs`.
  - Red: `pg_` test seeds 3 published and 2 draft problems and asserts `solved.published_total = 3`, with the response still `solved.total` correct. Run it and see it fail.
  - Green: add the count as a subquery in the existing single statement (no new round trip).
  - Check: `cargo test -p counterspell-server --all-features --locked -- --ignored pg_dashboard_query`, then the Rust gate.
  - Rust lesson: explain why the count is a scalar subquery inside one statement.
  - _Requirements: 19.1, 19.7, 19.9_

- [ ] 7. **T05 Server: add `activity_stats[].attempts` (unit and SQL)**
  - Files: `crates/server/src/dashboard/types.rs`, `crates/server/src/dashboard/query.rs`.
  - Red: unit test asserts `attempts` on each activity item and that it is at least `completed_submits`.
  - Green: add the field to `ActivityDayStats` and the raw type. In `DASHBOARD_SQL`, count the owner's completed Run and Submit rows per UTC date.
  - Check: `cargo test -p counterspell-server --all-features --locked dashboard`, then the Rust gate.
  - Rust lesson: explain how a `count(*)` grouped by date is a single pass over rows the query already filtered.
  - _Requirements: 19.2, 19.6, 19.9_

- [ ] 8. **T06 Server: pg test for `attempts` and ownership**
  - Files: `crates/server/tests/pg_dashboard_query.rs`, `crates/server/tests/pg_dashboard_privacy.rs`.
  - Red: `pg_` tests. One learner has a Run and a Submit on the same UTC day, one unfinished row, and one row on a different day. Assert `attempts` counts only the two completed rows. A second learner's rows must not change the first learner's `attempts`.
  - Green: fix any SQL gap these tests expose. Do not weaken the assertions.
  - Check: `cargo test -p counterspell-server --all-features --locked -- --ignored pg_dashboard`, then the Rust gate.
  - _Requirements: 19.2, 19.7, 19.9_

- [ ] 9. **T07 Server: `recent_judged_submissions[].familiar_mood` (1–5, nullable)**
  - Files: `crates/server/src/dashboard/types.rs`, `crates/server/src/dashboard/query.rs`.
  - Red: unit tests assert a row with `familiar_mood = 4` maps to `Some(4)`, a null maps to `None`, and a value of 6 is a decode error. Also assert `active_submissions` rows emit `familiar_mood: null`.
  - Green: add the field to `DashboardSubmission`, the raw type and the SQL select (`s.familiar_mood`).
  - Check: `cargo test -p counterspell-server --all-features --locked dashboard`, then the Rust gate.
  - Rust lesson: explain `Option<u8>` for a value that may be absent, and why a range check belongs in the mapper.
  - _Requirements: 19.3, 19.6, 19.9_

- [ ] 10. **T08 Server: `recent_judged_submissions[].ghost_found` (boolean)**
  - Files: `crates/server/src/dashboard/types.rs`, `crates/server/src/dashboard/query.rs`, `crates/server/tests/pg_dashboard_privacy.rs`.
  - Red: unit test asserts `ghost_found` is serialised as a boolean. `pg_` test seeds a submission with a `ghost` run event and one without, and asserts only the first is `true`. Add a privacy assertion that the response body contains no `code`, no `ghost_input`, and no run-event `payload` text.
  - Green: add `EXISTS (SELECT 1 FROM run_events e WHERE e.submission_id = s.id AND e.type = 'ghost')` in the judged and active selects. Never select `payload`.
  - Check: `cargo test -p counterspell-server --all-features --locked -- --ignored pg_dashboard`, then the Rust gate.
  - Rust lesson: explain why `EXISTS` stops at the first matching row.
  - _Requirements: 19.4, 19.7, 19.9_

- [ ] 11. **T09 Server: `total_published` on `GET /api/problems`**
  - Files: `crates/server/src/catalogue/dto.rs`, `crates/server/src/catalogue/read.rs`, `crates/server/src/catalogue/handlers.rs`, `crates/server/tests/pg_catalogue_api.rs`.
  - Red: unit test on `ProblemListResponse` JSON asserts `total_published`. `pg_` test seeds 201 published problems and asserts `total_published = 201` while `problems.len() = 200`. A filter must not change `total_published`.
  - Green: add `count_published(pool)` to `read.rs`. Call it from the handler and fill the field. Map errors to the existing catalogue error path.
  - Check: `cargo test -p counterspell-server --all-features --locked catalogue`, `cargo test -p counterspell-server --all-features --locked -- --ignored pg_catalogue_api`, then the Rust gate.
  - Rust lesson: explain `u64::try_from` for turning a database `i64` into an unsigned count.
  - _Requirements: 19.5, 19.6, 19.9_

- [ ] 12. **T10 Web: dashboard parser accepts the four new fields**
  - Files: `web/src/lib/dashboard/types.ts`, `web/src/lib/dashboard/types.test.ts`.
  - Red: example tests for each new field present, absent, `null`, and out of range (mood 0 or 6, negative count, `publishedTotal < solved.total`, `attempts < completed_submits`). Absent or `null` gives `null`. Out of range throws `ContractError`.
  - Green: add `publishedTotal`, `attempts`, `familiarMood` and `ghostFound` to the types and reader. Keep all existing keys.
  - Check: `npm --prefix web run test -- dashboard/types`, then `npm --prefix web run check`.
  - _Requirements: 19.6, 19.8, 1.3, 1.6_

- [ ] 13. **T11 Web: add `fast-check` and the parser property tests**
  - Blocked until H02(a) is approved. If not approved, log it in the blockers file and skip this task.
  - Files: `web/package.json`, `web/package-lock.json`, `web/src/lib/dashboard/types.property.test.ts` (new), `THIRD-PARTY-NOTICES.md` (only if H02 says so).
  - Red: Property 1 test generates dashboard bodies with any subset of the new fields removed, `null`, or valid, and asserts pre-existing fields parse unchanged. It also generates invalid new values and asserts `ContractError`.
  - Green: install `fast-check` as a dev dependency only. No runtime import.
  - Check: `npm --prefix web run test -- types.property`, then `npm --prefix web run check`.
  - _Requirements: 19.6, 19.8, 19.9, 1.3, 1.6_

- [ ] 14. **T12 Web: typed catalogue client and parser**
  - Files: `web/src/lib/catalogue/types.ts` (new), `web/src/lib/catalogue/client.ts` (new), `web/src/lib/catalogue/types.test.ts` (new), `web/src/lib/catalogue/client.test.ts` (new).
  - Red: parser tests assert rows parse to `CatalogueProblem`, `totalPublished` is `null` when absent, a 201-row body is rejected, an unknown `status` is rejected, and `status: null` is allowed for anonymous callers. Client test asserts `loadCatalogue` calls `/api/problems` through the same request helper that the dashboard client uses (confirm the name in `web/src/lib/dashboard/client.ts`).
  - Green: implement the parser and client, with no DOM code.
  - Check: `npm --prefix web run test -- catalogue`, then `npm --prefix web run check`.
  - _Requirements: 1.2, 1.6, 19.5, 19.8_

- [ ] 15. **T13 Web: Grimoire route reads the catalogue through the typed client**
  - Files: `web/src/routes/problems/+page.svelte`, `web/src/routes/problems/page.test.ts` (new).
  - Red: component test mocks `fetch` with a malformed body and asserts no catalogue rows render, only the existing error text. A valid body renders the same rows as before.
  - Green: replace the inline cast with `loadCatalogue()`. Keep the existing markup and styling. This is not a visual change.
  - Check: `npm --prefix web run test -- problems/page`, then `npm --prefix web run build`.
  - _Requirements: 1.2, 1.6, 18.4_

- [ ] 16. **T14 Web: `summariseActivity(stats, today)` counts the trailing 12 months**
  - Files: `web/src/lib/dashboard/summary.ts`, `web/src/lib/dashboard/summary.test.ts`, every call site of `summariseActivity` (found by search in `web/src`).
  - Red: example test for `today = 2026-12-02` and a date exactly 12 months earlier, which is excluded. Add the property test `web/src/lib/dashboard/summary.property.test.ts` (Property 5): the count equals the dates `d` with `subtractUtcMonths(today,12) < d <= today` and `distinctProblems > 0`.
  - Green: add the `today` argument and update call sites in the same edit. Keep existing tests and update only the call signature.
  - Check: `npm --prefix web run test -- summary`, then `npm --prefix web run check`.
  - _Requirements: 11.4, 1.1_

---

### Wave 3: scene component and motion budget

- [ ] 17. **T15 Motion core: pure gate functions and their property test**
  - Files: `web/src/lib/motion/motion-core.ts` (new), `web/src/lib/motion/motion-core.test.ts` (new), `web/src/lib/motion/motion-core.property.test.ts` (new).
  - Red: examples for `loopsRunning` (true only when motion is not reduced, the document is visible and the stage is on screen) and `reactionAllowed` (false under reduced motion). Property 3 test over all combinations and sequences of inputs.
  - Green: implement the two pure functions. No DOM, no Svelte imports.
  - Check: `npm --prefix web run test -- motion-core`, then `npm --prefix web run check`.
  - _Requirements: 7.1, 7.4, 7.5, 7.6, 23.2_

- [ ] 18. **T16 Motion controller: runes wrapper over `matchMedia`, visibility and IntersectionObserver**
  - Files: `web/src/lib/motion/motion.svelte.ts` (new), `web/src/lib/motion/motion.svelte.test.ts` (new).
  - Red: test with a fake `matchMedia` and `document.hidden`. Toggling reduced motion, hiding the document (`visibilitychange`), and a fake `IntersectionObserver` leaving and re-entering the viewport must each flip `running`. With no `IntersectionObserver`, `onScreen` defaults to true.
  - Green: implement `createMotion(element)` with `$derived` and cleanup in `$effect`. Clean up every listener and observer.
  - Check: `npm --prefix web run test -- motion.svelte`, then `npm --prefix web run check`.
  - _Requirements: 7.4, 7.5, 7.6, 23.2_

- [ ] 19. **T17 Scene layer table**
  - Files: `web/src/lib/scene/layers.ts` (new), `web/src/lib/scene/layers.test.ts` (new).
  - Red: the test holds hand-copied literal values from `ANIMATION-NOTES.md` for every layer: z-order, left/top %, width %, opacity and origin. It asserts that only `sky` is eager, and every layer has an intrinsic `width` and `height`.
  - Green: export `SCENE_LAYERS` with those values and the `srcset` variants listed in the notes.
  - Check: `npm --prefix web run test -- scene/layers`, then `npm --prefix web run check`.
  - _Requirements: 5.1, 5.2, 5.4, 8.1, 8.2_

- [ ] 20. **T18 SceneStage: static render with lazy loading and error hiding**
  - Files: `web/src/lib/scene/SceneStage.svelte` (new), `web/src/lib/scene/SceneStage.test.ts` (new).
  - Red: the test renders the stage and asserts 11 layers in z-order, every image with `alt=""`, `aria-hidden="true"`, `decoding="async"`, and `loading="lazy"` except sky. It asserts no `<video>`. An `error` event on one image hides only that layer.
  - Green: render the layers from `SCENE_LAYERS`. Set the placeholder colour `#0d1214` on the wrapper.
  - Check: `npm --prefix web run test -- SceneStage`, then `npm --prefix web run check`.
  - _Requirements: 5.1, 5.2, 5.9, 4.4, 8.1, 8.2, 8.3, 8.4_

- [ ] 21. **T19 SceneStage crop, mask and container**
  - Files: `web/src/lib/scene/scene-stage.css` (new), `web/src/lib/scene/SceneStage.svelte`, `web/src/lib/scene/scene-stage.test.ts` (new).
  - Red: a CSS-text test asserts `.scene-crop` has `overflow: hidden`, `.scene` has `container-type: inline-size` and `aspect-ratio: 16/9`, and the hero and band variants use the masks and anchors from design (hero left-to-right mask, band anchor `top: -18%`, mobile hero top-to-bottom mask).
  - Green: add the CSS and the `variant` prop (`hero` or `band`).
  - Check: `npm --prefix web run test -- scene-stage`, then `npm --prefix web run build`.
  - _Requirements: 5.3, 5.5, 5.6, 5.7_

- [ ] 22. **T20 Scene keyframes and motion budget**
  - Files: `web/src/lib/scene/scene-motion.css` (new), `web/src/lib/scene/scene-motion.test.ts` (new), `web/src/lib/scene/SceneStage.svelte`.
  - Red: a CSS-text test asserts that keyframes touch only `transform`, `opacity`, `visibility` and the moon's `filter`. It asserts fog durations are at least 12 s, trees 12 s, smoke 9 s and 18 s, and `will-change: transform` appears only on the animated fog, tree, smoke and bat selectors.
  - Green: copy the keyframes from `ANIMATION-NOTES.md` with the durations from design. Scope them under `.scene`.
  - Check: `npm --prefix web run test -- scene-motion`, then `npm --prefix web run build`.
  - _Requirements: 6.1, 6.2, 6.9, 5.1_

- [ ] 23. **T21 Bats: one near bat and one distant bat**
  - Files: `web/src/lib/scene/SceneStage.svelte`, `web/src/lib/scene/bats.css` (new), `web/src/lib/scene/SceneStage.test.ts`.
  - Red: test that the default render shows one near bat (`nearBats = ['a']`) and one distant bat. Test that the near bat crossing duration is 11 s and the flap is 0.6 s. Test that a flap uses four frames `06a`, `06b`, `06c`, `06b`.
  - Green: add the bat wrappers and the `nearBats` and `distantBats` props with defaults. Do not render bats B and C by default.
  - Check: `npm --prefix web run test -- SceneStage`, then `npm --prefix web run check`.
  - _Requirements: 6.4, 5.2_

- [ ] 24. **T22 SceneStage pause and reduced-motion still composition**
  - Files: `web/src/lib/scene/scene-motion.css`, `web/src/lib/scene/SceneStage.svelte`, `web/src/lib/scene/SceneStage.test.ts`, `web/src/lib/scene/scene-motion.test.ts`.
  - Red: test that `data-motion="off"` on the root sets `animation-play-state: paused`. Test that the `prefers-reduced-motion` block sets `animation: none`, the moon glow at opacity 0.55, the smoke ghost and distant bats hidden, and near bat A parked at `translateX(60cqw)`.
  - Green: copy the reduced-motion block from the notes verbatim, scoped to `.scene`. Bind `data-motion` from `createMotion` (T16).
  - Check: `npm --prefix web run test -- scene`, then `npm --prefix web run build`.
  - _Requirements: 7.2, 7.4, 7.5, 7.6, 23.2_

- [ ] 25. **T23 Wraith float**
  - Files: `web/src/lib/scene/Wraith.svelte` (new), `web/src/lib/scene/Wraith.test.ts` (new), `web/src/lib/scene/wraith.css` (new).
  - Red: CSS-text test asserts an 8 s ease-in-out loop with a vertical travel between 6 px and 10 px. Component test asserts the image has an explicit `width` and `height`, `alt=""`, `loading="lazy"`, and that the `name` prop selects `wraith-pale` or `wraith-green` from `web/static/art/creatures/`.
  - Green: add the component with a `data-motion` gate.
  - Check: `npm --prefix web run test -- Wraith`, then `npm --prefix web run build`.
  - _Requirements: 6.3, 5.5, 5.6, 8.2_

- [ ] 26. **T24 Lantern and candle glow props**
  - Files: `web/src/lib/scene/Lantern.svelte` (new), `web/src/lib/scene/props.css` (new), `web/src/lib/scene/props.test.ts` (new).
  - Red: CSS-text test asserts the lantern sways over 6 s with rotation at most ±2°, and the candle glow varies opacity over 4 s. Both are gated by `data-motion`.
  - Green: add the lantern component and the glow keyframes. The lantern is positioned with a class that the ledger panel will use later (T45).
  - Check: `npm --prefix web run test -- props`, then `npm --prefix web run build`.
  - _Requirements: 6.5, 6.6_

- [ ] 27. **T25 Skeleton primitive**
  - Files: `web/src/lib/shared/Skeleton.svelte` (new), `web/src/lib/shared/Skeleton.test.ts` (new).
  - Red: test that the skeleton renders a box with a fixed `height` or `aspect-ratio`, `aria-hidden="true"`, and no shimmer when reduced motion is on. The shimmer reuses the existing `.skeleton` class from `web/src/app.css`.
  - Green: implement the component.
  - Check: `npm --prefix web run test -- Skeleton`, then `npm --prefix web run check`.
  - _Requirements: 14.1, 14.7, 18.1, 6.8_

---

### Wave 4: familiar and dashboard hero

- [ ] 28. **T26 Familiar: reaction decision and marker store**
  - Files: `web/src/lib/familiar/seen-result.ts` (new), `web/src/lib/familiar/seen-result.test.ts` (new).
  - Red: examples for `decideReaction`. A null latest id never reacts. A null marker stores the id and does not react (first visit). The same id does not react. A new id reacts and sets the marker. Storage that throws yields null and no reaction. The key is `counterspell:familiar-seen:{userKey}`. A missing user key skips the store.
  - Green: implement the pure function and `localStorageMarkerStore`, with try/catch.
  - Check: `npm --prefix web run test -- seen-result`, then `npm --prefix web run check`.
  - _Requirements: 9.4, 9.5, 9.7, 9.6_

- [ ] 29. **T27 Familiar: reaction property test**
  - Files: `web/src/lib/familiar/seen-result.property.test.ts` (new).
  - Red: Property 4. For any sequence of loads with an id or none, starting from an empty store, the number of reactions equals the number of loads whose id is non-null and differs from the marker stored before that load, excluding the first id ever seen. After each load the marker equals the newest non-null id.
  - Green: fix `seen-result.ts` only if the property finds a real gap.
  - Check: `npm --prefix web run test -- seen-result.property`, then `npm --prefix web run check`.
  - _Requirements: 9.4, 9.5, 9.6, 9.7_

- [ ] 30. **T28 Familiar: pure dashboard model**
  - Files: `web/src/lib/familiar/dashboard-familiar.ts` (new), `web/src/lib/familiar/dashboard-familiar.test.ts` (new).
  - Red: examples for `familiarModel`. With a Latest_Result, the speech contains the verdict label and the problem title, or `problemSlug` when `problem` is null. The mood name is present only when `familiarMood` is set. The mood image is `moods/familiar-{n}-{name}.webp`. With no Latest_Result, the sleeping model uses the neutral orange still and the caption "The Familiar is asleep until your first run."
  - Green: implement the pure model using the existing `runStatusLabel` and `MOOD_NAMES` from `web/src/lib/familiar/types.ts`.
  - Check: `npm --prefix web run test -- dashboard-familiar`, then `npm --prefix web run check`.
  - _Requirements: 9.1, 9.2, 9.3, 9.7, 9.9, 1.4_

- [ ] 31. **T29 Familiar component: stills, idle bob, one reaction, speech bubble**
  - Files: `web/src/lib/dashboard/DashboardFamiliar.svelte` (new), `web/src/lib/dashboard/DashboardFamiliar.test.ts` (new).
  - Red: component tests. The still matches the model. On mount with a new id, the reaction class is added once and the marker is written at once. A seen id adds no class. Under reduced motion there is no reaction and the still shows at once. The bubble has an `aria-live` text equivalent. The component never calls `setInterval` or `setTimeout` that changes mood (assert with a spy).
  - Green: implement the still, the `data-motion` bob (5 s, at most 4 px), a single 1000 ms `.react` keyframe cleared on `animationend`, and an absolutely positioned bubble inside the art zone. Use no GSAP.
  - Check: `npm --prefix web run test -- DashboardFamiliar`, then `npm --prefix web run build`.
  - _Requirements: 6.7, 7.3, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.8, 9.9_

- [ ] 32. **T30 Hero text zone**
  - Files: `web/src/lib/dashboard/DashboardHero.svelte` (new), `web/src/lib/dashboard/DashboardHero.test.ts` (new).
  - Red: tests. With `review_summary`, the hero features the review challenge and labels it "Spaced review". Otherwise it features the first suggested challenge. At most one concept chip. The reason sentence comes from `selectPrimaryAction`. The due line shows only when `dueCount > 0`. With no featured problem, the first-spell invitation links to `/problems`.
  - Green: implement the text zone with the Type_Scale classes from T01. Use buttons 44 px high. Use `--accent-candle` for "Start practice" with `--bg` text.
  - Check: `npm --prefix web run test -- DashboardHero`, then `npm --prefix web run check`.
  - _Requirements: 10.1, 10.2, 10.6, 10.7, 1.4, 2.2, 3.5_

- [ ] 33. **T31 Random unsolved picker and property test**
  - Files: `web/src/lib/catalogue/random-unsolved.ts` (new), `web/src/lib/catalogue/random-unsolved.test.ts` (new), `web/src/lib/catalogue/random-unsolved.property.test.ts` (new).
  - Red: examples and Property 6. `null` when no problem is `attempted` or `unattempted`. The `rng = i / k` value returns the i-th pool element. The result is always from the pool.
  - Green: implement `unsolvedPool` and `pickRandomUnsolved(problems, rng)`. Inject `rng`. Do not call `Math.random` inside.
  - Check: `npm --prefix web run test -- random-unsolved`, then `npm --prefix web run check`.
  - _Requirements: 10.4, 17.9, 17.10_

- [ ] 34. **T32 Hero random button and art zone sizing**
  - Files: `web/src/lib/dashboard/DashboardHero.svelte`, `web/src/lib/dashboard/DashboardHero.test.ts`, `web/src/lib/dashboard/dashboard-hero.css` (new).
  - Red: test that "Random unsolved" calls `loadCatalogue`, then navigates to the picked slug. A `null` result or a thrown error keeps the learner on the page and shows text in a `role="status"` span. The button sets `aria-busy` while loading. CSS test asserts the hero is 1200 px wide and 260–280 px high at 1440 px, with 32 px padding, a 55/45 grid split, and at least 24 px below the buttons.
  - Green: wire the button, add the art zone with `SceneStage variant="hero"`, `Wraith name="wraith-pale"` and `DashboardFamiliar`.
  - Check: `npm --prefix web run test -- DashboardHero`, then `npm --prefix web run build`.
  - _Requirements: 10.3, 10.4, 10.5, 10.8, 5.5, 5.7_

---

### Wave 5: dashboard sections

- [ ] 35. **T33 Stats strip: four statistics and reviews**
  - Files: `web/src/lib/dashboard/StatsStrip.svelte` (new), `web/src/lib/dashboard/StatsStrip.test.ts` (new).
  - Red: tests. Spells solved shows "`total` / `published_total`" when present, else `total` alone. Streak shows `streak.current_days` with "Practised today" when `active_today`. Active days come from `summariseActivity`. Reviews due is 0 when `review_summary` is null. Numbers use JetBrains Mono 28–32 px. Icons are `objects/grimoire`, `objects/candle-flame-96`, `objects/crystal-ball-128` and `objects/hourglass` with explicit width and height.
  - Green: implement the strip with the design labels.
  - Check: `npm --prefix web run test -- StatsStrip`, then `npm --prefix web run check`.
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.8, 8.2_

- [ ] 36. **T34 Difficulty breakdown and its property test**
  - Files: `web/src/lib/dashboard/StatsStrip.svelte`, `web/src/lib/dashboard/StatsStrip.test.ts`, `web/src/lib/dashboard/difficulty-breakdown.property.test.ts` (new).
  - Red: Property 7 test: widths are `count / total * 100` and sum to 100 when total is above 0. All zero gives an empty track and the text "No spells solved yet". Also test the label "Solved by difficulty", the text `Easy n · Medium n · Hard n`, and shape markers (circle, diamond, triangle) for difficulty, not colour alone.
  - Green: implement the breakdown and its own track, separate from completion. Difficulty uses neutral tokens (Easy `--accent-moss`, Medium `--accent-candle`, Hard `--info`).
  - Check: `npm --prefix web run test -- difficulty-breakdown StatsStrip`, then `npm --prefix web run check`.
  - _Requirements: 11.5, 11.6, 11.7, 3.7, 3.6_

- [ ] 37. **T35 Ledger: heatmap model gains attempts, tooltip lines and aria labels**
  - Files: `web/src/lib/dashboard/heatmap.ts`, `web/src/lib/dashboard/heatmap.test.ts`.
  - Red: examples. `attempts` is `null` when absent. `tooltipLines(day)` returns the date, "n distinct problems", "n accepted solutions" with singular and plural forms, and an attempts line only when `attempts` is set. `ariaLabel` uses the same parts. `activeDayList(view)` returns the active, in-range, non-future days, newest first.
  - Green: extend the existing model. Keep every existing test.
  - Check: `npm --prefix web run test -- heatmap`, then `npm --prefix web run check`.
  - _Requirements: 12.3, 12.7, 12.9, 12.11_

- [ ] 38. **T36 Ledger: property tests for tooltips, labels and month positions**
  - Files: `web/src/lib/dashboard/heatmap.property.test.ts` (new).
  - Red: Property 13 (tooltip and label state exactly the day's counts, and an attempts line only when `attempts` is set). Property 15 (each month label sits over the week containing day 1, except the optional first partial label at column 0). Include the existing leap-year and month-boundary behaviour.
  - Green: fix `heatmap.ts` only if a property finds a gap.
  - Check: `npm --prefix web run test -- heatmap.property`, then `npm --prefix web run check`.
  - _Requirements: 12.4, 12.7, 12.9, 12.11, 3.7_

- [ ] 39. **T37 Ledger keyboard model: nextCell and its property test**
  - Files: `web/src/lib/dashboard/ledger-nav.ts` (new), `web/src/lib/dashboard/ledger-nav.test.ts` (new), `web/src/lib/dashboard/ledger-nav.property.test.ts` (new).
  - Red: examples for ArrowUp/Down (±1), ArrowLeft/Right (±7), Home and End (first and last selectable), and a blocked move keeping the index. Property 14 over any grid length that is a multiple of 7 and any selectable mask.
  - Green: implement `nextCell(index, key, selectable)`.
  - Check: `npm --prefix web run test -- ledger-nav`, then `npm --prefix web run check`.
  - _Requirements: 12.8, 4.2_

- [ ] 40. **T38 CandleLedger: grid, legend, today ring and range control**
  - Files: `web/src/lib/dashboard/CandleLedger.svelte` (new), `web/src/lib/dashboard/CandleLedger.test.ts` (new).
  - Red: tests. A `role="grid"` with Mon–Sun rows and a named label. Cells 21 px at 6 and 3 months, 11 px at 1 year. The intensity legend reads "Unlit" to "Blazing" as text. Today has a dashed inner ring. The summary line comes from the model. The range toggle is a Bits UI `ToggleGroup` (3, 6, 1 year). The default is 6 when `matchMedia('(min-width: 768px)')` matches, else 3. Unlit cells have a border and a text label.
  - Green: render the grid from `buildContributionHeatmap`. Use the Steel Night intensity tokens from the design.
  - Check: `npm --prefix web run test -- CandleLedger`, then `npm --prefix web run build`.
  - _Requirements: 12.1, 12.2, 12.5, 12.6, 12.10, 3.7, 3.2_

- [ ] 41. **T39 CandleLedger: keyboard focus, tooltip and text alternative**
  - Files: `web/src/lib/dashboard/CandleLedger.svelte`, `web/src/lib/dashboard/CandleLedger.test.ts`.
  - Red: tests. Exactly one cell has `tabindex="0"`. Arrow keys and Home and End move focus with `nextCell`. Focus, pointer enter, and tap show one shared `role="tooltip"` with `aria-describedby`. Escape hides it. A `<details>` "List active days" holds the same lines as an `<ol>`.
  - Green: add the roving tabindex, the shared tooltip, and the `<details>` list.
  - Check: `npm --prefix web run test -- CandleLedger`, then `npm --prefix web run check`.
  - _Requirements: 12.7, 12.8, 12.9, 4.1, 4.2, 4.3_

- [ ] 42. **T40 CandleLedger: empty state and month-label placement**
  - Files: `web/src/lib/dashboard/CandleLedger.svelte`, `web/src/lib/dashboard/CandleLedger.test.ts`.
  - Red: with empty `activity_stats`, the component shows the unlit candle (the `unattempted` icon from T53 when it exists; until then use an inline SVG) and "Light your first candle: practise a spell." with a link to `/problems`, and no grid summary. Month labels render at their `column` in a header row.
  - Green: implement the empty state and the month header.
  - Check: `npm --prefix web run test -- CandleLedger`, then `npm --prefix web run check`.
  - _Requirements: 12.12, 14.4, 12.4_

- [ ] 43. **T41 Concept chips**
  - Files: `web/src/lib/dashboard/ConceptChips.svelte` (new), `web/src/lib/dashboard/ConceptChips.test.ts` (new).
  - Red: tests. Each chip is an `<a href="/problems?concept={encodeURIComponent(slug)}">` with the name and `failure_count` in JetBrains Mono, and an `aria-label` such as "{name}, {n} failed attempts, open in Grimoire". The list is omitted when `weak_concepts` is empty.
  - Green: implement the component.
  - Check: `npm --prefix web run test -- ConceptChips`, then `npm --prefix web run check`.
  - _Requirements: 13.2, 13.3, 13.9_

- [ ] 44. **T42 Recent submissions: judged rows**
  - Files: `web/src/lib/dashboard/RecentSubmissions.svelte` (new), `web/src/lib/dashboard/RecentSubmissions.test.ts` (new).
  - Red: tests. Each row is 60 px high with the problem title, `lang · passed/total tests` in JetBrains Mono, the verdict word with an `aria-hidden` icon (check, cross, bolt, hourglass or exclamation), and the finish time. `ghost_found: true` shows "ghost counterexample" with a ghost icon and text. Verdict colour: `--success` for accepted, `--danger` for failures.
  - Green: implement the judged rows.
  - Check: `npm --prefix web run test -- RecentSubmissions`, then `npm --prefix web run check`.
  - _Requirements: 13.4, 13.5, 3.6, 3.7_

- [ ] 45. **T43 Recent submissions: active rows, history link and empty state**
  - Files: `web/src/lib/dashboard/RecentSubmissions.svelte`, `web/src/lib/dashboard/RecentSubmissions.test.ts`.
  - Red: tests. Active rows show lifecycle words ("Queued", "Running", "Checking") with no verdict and come first. The footer links to `/dashboard/submissions`. With no judged and no active rows, the sleeping Familiar (`DashboardFamiliar` sleeping state, 72 px) and "No runs yet. Open a spell and press Run." with a link to `/problems` show.
  - Green: add the active rows, footer and empty state.
  - Check: `npm --prefix web run test -- RecentSubmissions`, then `npm --prefix web run check`.
  - _Requirements: 13.6, 13.7, 14.5_

- [ ] 46. **T44 Extra challenges rows**
  - Files: `web/src/lib/dashboard/ExtraChallenges.svelte` (new), `web/src/lib/dashboard/ExtraChallenges.test.ts` (new).
  - Red: tests. One `<ol>` with each suggested challenge other than the featured problem as a single link row, 56 px high, with title, difficulty label with its shape marker, and first concept. The list is omitted when empty.
  - Green: implement the component from `selectPrimaryAction(...).secondary`.
  - Check: `npm --prefix web run test -- ExtraChallenges`, then `npm --prefix web run check`.
  - _Requirements: 13.8, 1.1_

- [ ] 47. **T45 Retire the old heatmap component**
  - Files: `web/src/lib/dashboard/ContributionHeatmap.svelte` (delete), `web/src/lib/dashboard/ContributionHeatmap.test.ts` (tests move, not deleted), `web/src/lib/dashboard/CandleLedger.test.ts`.
  - Red: move each assertion from `ContributionHeatmap.test.ts` into `CandleLedger.test.ts`, so the new file covers them. Run and confirm the moved tests fail against the empty component, then pass.
  - Green: delete `ContributionHeatmap.svelte` only after the moved tests pass. Leave `PracticeCalendar.svelte` alone unless no file imports it. If none does, retire it in the same way.
  - Check: `npm --prefix web run test`, then `npm --prefix web run check`.
  - _Requirements: 12.1, 1.1_

- [ ] 48. **T46 Dashboard screen recomposition**
  - Files: `web/src/lib/dashboard/DashboardScreen.svelte`, `web/src/lib/dashboard/DashboardScreen.test.ts`, `web/src/lib/dashboard/dashboard-layout.css` (new).
  - Red: tests. The screen renders the hero, the stats strip, then a 62:38 split of the ledger panel (with the lantern prop from T24 placed outside the range controls) and recent submissions, then extra challenges. The `load` prop and the four phases stay. Any old assertion on the replaced layout changes in the same edit with `test-change: DSH-1`.
  - Green: compose the new panels from props only. No panel fetches data.
  - Check: `npm --prefix web run test -- DashboardScreen`, then `npm --prefix web run build`.
  - _Requirements: 13.1, 1.1, 10.2, 6.6_

- [ ] 49. **T47 Dashboard states: loading, signed out, error, and empty**
  - Files: `web/src/lib/dashboard/DashboardScreen.svelte`, `web/src/lib/dashboard/DashboardScreen.test.ts`.
  - Red: tests. While loading, skeletons match the hero, strip, ledger and submissions boxes. Signed out shows the existing message and link. A network, server or contract error shows a themed plain-text message with "Try again", which calls `refresh()`. Empty activity, no submissions, and no featured problem each show their invitation, and every panel keeps its final box size.
  - Green: add the states using the `Skeleton` primitive (T25).
  - Check: `npm --prefix web run test -- DashboardScreen`, then `npm --prefix web run check`.
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 1.6_

---

### Wave 6: Grimoire sections

- [ ] 50. **T48 Catalogue view model and its grouping property**
  - Files: `web/src/lib/grimoire/catalogue-view.ts` (new), `web/src/lib/grimoire/catalogue-view.test.ts` (new), `web/src/lib/grimoire/catalogue-view.property.test.ts` (new).
  - Red: examples and Property 8. Every problem is in exactly one school group. Groups keep first-seen API order. `total` and `solved` are correct. `masteredCount` is the solved count. Topic counts are correct.
  - Green: implement `buildCatalogueView(problems, filters)` with default filters.
  - Check: `npm --prefix web run test -- catalogue-view`, then `npm --prefix web run check`.
  - _Requirements: 1.2, 15.2, 15.4, 15.8_

- [ ] 51. **T49 Unsolved-first sort and its property test**
  - Files: `web/src/lib/grimoire/catalogue-view.ts`, `web/src/lib/grimoire/catalogue-view.test.ts`, `web/src/lib/grimoire/sort.property.test.ts` (new).
  - Red: Property 9. `sortUnsolvedFirst` is a stable permutation with every non-solved row before every solved row.
  - Green: implement the stable sort (`Array.prototype.sort` is stable; copy the array first).
  - Check: `npm --prefix web run test -- sort.property catalogue-view`, then `npm --prefix web run check`.
  - _Requirements: 15.7_

- [ ] 52. **T50 Filter model: defaults, matching and search**
  - Files: `web/src/lib/grimoire/filters.ts` (new), `web/src/lib/grimoire/filters.test.ts` (new).
  - Red: examples. Search is case-insensitive on trimmed text across title, track name and concept names. Difficulty, status (unsolved = `unattempted` or `attempted`, `null` matches as unsolved for anonymous), school, and topics (AND semantics) combine with AND.
  - Green: implement `FilterState`, `DEFAULT_FILTERS` and `matches`.
  - Check: `npm --prefix web run test -- grimoire/filters`, then `npm --prefix web run check`.
  - _Requirements: 17.1, 17.2_

- [ ] 53. **T51 Filter chips, clear-all and the filter property test**
  - Files: `web/src/lib/grimoire/filters.ts`, `web/src/lib/grimoire/filters.test.ts`, `web/src/lib/grimoire/filters.property.test.ts` (new).
  - Red: Property 10. The result equals the problems that match every non-default part. `matchCount` is the result length. Chip count is non-default parts plus one per extra topic. Removing a chip resets only that part. `clearAll` returns defaults.
  - Green: implement `activeChips`, `removeChip` and `clearAll`.
  - Check: `npm --prefix web run test -- filters`, then `npm --prefix web run check`.
  - _Requirements: 17.3, 17.4, 17.5, 18.2_

- [ ] 54. **T52 Concept query and school expansion, with their property tests**
  - Files: `web/src/lib/grimoire/filters.ts`, `web/src/lib/grimoire/filters.test.ts`, `web/src/lib/grimoire/filters.property.test.ts`.
  - Red: Property 11 (with a non-empty search, every school with a match is expanded, whatever the manual collapse set). Property 12 (`applyConceptParam` adds the slug only when known, and otherwise returns the state unchanged).
  - Green: implement `applyConceptParam` and `expandedSchools`.
  - Check: `npm --prefix web run test -- filters`, then `npm --prefix web run check`.
  - _Requirements: 17.6, 17.7, 17.8_

- [ ] 55. **T53 Candle status icons**
  - Files: `web/src/lib/grimoire/status-icon.ts` (new), `web/src/lib/grimoire/status-icon.test.ts` (new), `web/src/lib/grimoire/CandleStatusIcon.svelte` (new), `web/src/lib/grimoire/CandleStatusIcon.test.ts` (new).
  - Red: `statusIcon` returns the names "Not attempted", "Attempted", "Solved", and "Sign in to track progress" for `null`. Component tests: the unattempted icon has no flame, attempted has a smoke wisp, solved has a teardrop flame in `--success`. No lock, keyhole, chain or tombstone path (assert on the SVG path count and shape names). A tooltip opens on hover and focus with the same text.
  - Green: add inline SVG icons on a shared candle body, in Steel Night tokens.
  - Check: `npm --prefix web run test -- CandleStatusIcon status-icon`, then `npm --prefix web run check`.
  - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 3.7_

- [ ] 56. **T54 Flame flicker on row hover and focus**
  - Files: `web/src/lib/grimoire/CandleStatusIcon.svelte`, `web/src/lib/grimoire/CandleStatusIcon.test.ts`, `web/src/lib/grimoire/grimoire-row.css` (new).
  - Red: CSS-text test asserts the flicker keyframes run only under `.row:hover` and `.row:focus-visible`, and never under reduced motion. Component test asserts no animation class is applied without hover.
  - Green: add the flicker CSS (opacity 0.85 to 1, scaleY 0.96 to 1).
  - Check: `npm --prefix web run test -- CandleStatusIcon`, then `npm --prefix web run build`.
  - _Requirements: 6.10, 16.5_

- [ ] 57. **T55 Continue target**
  - Files: `web/src/lib/grimoire/continue-target.ts` (new), `web/src/lib/grimoire/continue-target.test.ts` (new).
  - Red: examples. `continueTarget(recent, problems)` returns the newest `recent_submissions` problem whose catalogue status is `attempted`. Otherwise it returns the first `unattempted` in catalogue order. Anonymous (null recent) and no candidates return null.
  - Green: implement the pure function.
  - Check: `npm --prefix web run test -- continue-target`, then `npm --prefix web run check`.
  - _Requirements: 15.10, 17.10, 18.5_

- [ ] 58. **T56 Grimoire header band**
  - Files: `web/src/lib/grimoire/GrimoireHeaderBand.svelte` (new), `web/src/lib/grimoire/GrimoireHeaderBand.test.ts` (new).
  - Red: tests. The title is "Grimoire" (Geist 32/40), the supporting line is "Every published spell, grouped by school of magic.", and the progress line for a signed-in caller reads "N of M spells mastered" with a thin bar labelled the same. Anonymous callers see the published count and no progress line. When `totalPublished > problems.length`, a notice reads "Showing the first {n} spells.". The art zone is `SceneStage variant="band"` with `Wraith name="wraith-green"`.
  - Green: implement the band with the existing typography classes.
  - Check: `npm --prefix web run test -- GrimoireHeaderBand`, then `npm --prefix web run build`.
  - _Requirements: 15.1, 15.2, 15.3, 5.6, 5.7_

- [ ] 59. **T57 Grimoire sidebar and streak nudge**
  - Files: `web/src/lib/grimoire/GrimoireSidebar.svelte` (new), `web/src/lib/grimoire/GrimoireSidebar.test.ts` (new), `web/src/lib/grimoire/CandleStreakNudge.svelte` (new).
  - Red: tests. "All spells" plus one entry per school with `solved/total` in JetBrains Mono and `aria-pressed`. The topics list shows three topics and a "Show all topics ({n})" button that expands. The nudge shows "One spell a night keeps the streak alive. You're on {n} nights." when signed in with a streak, "Light a candle tonight to start a streak." at 0, and nothing when anonymous. The candle glow is gated by `data-motion` (4 s).
  - Green: implement the sidebar and nudge.
  - Check: `npm --prefix web run test -- GrimoireSidebar`, then `npm --prefix web run check`.
  - _Requirements: 15.8, 15.9, 6.5_

- [ ] 60. **T58 Filter toolbar, filter chips and live count**
  - Files: `web/src/lib/grimoire/GrimoireToolbar.svelte` (new), `web/src/lib/grimoire/FilterChips.svelte` (new), `web/src/lib/grimoire/GrimoireToolbar.test.ts` (new).
  - Red: tests. Controls for search, difficulty (All, Easy, Medium, Hard), status (Any, Unsolved, Solved; disabled for anonymous with the reason "Sign in to filter by progress"), school and topics. Each chip has a remove button named "Remove filter: {label}". "Clear all" shows when a chip exists. The match count is "{n} matching spells" in a `role="status"` live region that updates only when the number changes.
  - Green: implement the controls with Bits UI primitives, using the `--accent-moss-muted` boundary tokens and `.focus-candle` (T01).
  - Check: `npm --prefix web run test -- GrimoireToolbar`, then `npm --prefix web run build`.
  - _Requirements: 17.1, 17.3, 17.4, 17.5, 16.4, 3.2_

- [ ] 61. **T59 Toolbar actions: Continue, Random unsolved and the `/` shortcut**
  - Files: `web/src/lib/grimoire/GrimoireToolbar.svelte`, `web/src/lib/grimoire/GrimoireToolbar.test.ts`.
  - Red: tests. "Continue" is disabled with `aria-describedby` text when `continueTarget` is null, anonymous, or the dashboard failed. "Random unsolved" uses `pickRandomUnsolved` and is disabled with a reason when the pool is empty or the caller is anonymous. Pressing "/" when focus is not in an input, textarea, select or contenteditable moves focus to the search field.
  - Green: wire the buttons and a window `keydown` listener in `$effect`, with cleanup.
  - Check: `npm --prefix web run test -- GrimoireToolbar`, then `npm --prefix web run check`.
  - _Requirements: 15.10, 17.9, 17.10, 4.6, 18.5_

- [ ] 62. **T60 Grimoire list: school groups and rows**
  - Files: `web/src/lib/grimoire/GrimoireList.svelte` (new), `web/src/lib/grimoire/GrimoireList.test.ts` (new).
  - Red: tests. Each school header is a `<button aria-expanded>` with the school name, `solved / total` in mono, and a 90 px mini bar with `role="img"` and label "{solved} of {total} solved". Each row is a single `<a href="/problems/{slug}">` with one tab stop, 58–64 px high, the status icon, the title at 14–15 px, topic chips as spans inside the link, and the difficulty label right-aligned with its shape marker. The column label "Sorted: unsolved first" is static text.
  - Green: implement the list with rows sorted by `sortUnsolvedFirst`.
  - Check: `npm --prefix web run test -- GrimoireList`, then `npm --prefix web run check`.
  - _Requirements: 15.4, 15.5, 15.6, 15.7, 16.3, 3.7_

- [ ] 63. **T61 Grimoire states: loading, error, no matches and empty**
  - Files: `web/src/lib/grimoire/GrimoireList.svelte`, `web/src/lib/grimoire/GrimoireList.test.ts`, `web/src/lib/grimoire/GrimoireScreen.test.ts` (new, state cases only).
  - Red: tests. Loading shows skeleton rows and skeleton sidebar entries that match the final layout. A catalogue error shows plain-text "Try again" which repeats the request. No matches shows the empty grimoire, "No spells match these filters" and "Clear filters". An empty published list with default filters says no spells are published yet.
  - Green: add the states using `Skeleton` (T25).
  - Check: `npm --prefix web run test -- GrimoireList GrimoireScreen`, then `npm --prefix web run check`.
  - _Requirements: 18.1, 18.2, 18.3, 18.4_

- [ ] 64. **T62 Grimoire screen composition and dashboard isolation**
  - Files: `web/src/lib/grimoire/GrimoireScreen.svelte` (new), `web/src/lib/grimoire/GrimoireScreen.test.ts`.
  - Red: tests. The screen loads the catalogue, and loads the dashboard only when signed in. A dashboard failure omits the streak nudge, disables "Continue", and keeps the catalogue usable. The `?concept=` query is read once on mount; a known slug selects the topic and an unknown slug is ignored. Expanded schools use `expandedSchools`.
  - Green: compose the header band, sidebar, toolbar, chips and list.
  - Check: `npm --prefix web run test -- GrimoireScreen`, then `npm --prefix web run build`.
  - _Requirements: 17.7, 17.8, 18.5, 1.2_

- [ ] 65. **T63 Grimoire route reduced to the screen, neutral difficulty colours**
  - Files: `web/src/routes/problems/+page.svelte`, `web/src/routes/problems/page.test.ts`.
  - Red: test asserts the route renders `Seo`, `AppShell` and `GrimoireScreen`, and that no `DIFF_COLORS` mapping to `--success` or `--danger` remains (assert on the source text). The existing route test from T13 still passes.
  - Green: reduce the route to the composition. Remove `DIFF_COLORS` and `ProgressRing` use on this page (keep the file).
  - Check: `npm --prefix web run test -- problems`, then `npm --prefix web run build`.
  - _Requirements: 1.2, 3.6, 3.7_

---

### Wave 7: responsive layout

- [ ] 66. **T64 Dashboard responsive layout**
  - Files: `web/src/lib/dashboard/dashboard-layout.css`, `web/src/lib/dashboard/dashboard-layout.test.ts` (new).
  - Red: CSS-text tests. At 1280 and wider, content is 1200 px wide and the lower split is 62:38. At 1024–1279 the margin is 24 px and the split is 60:40. At 768–1023 the ledger and submissions stack. Below 768 the layout is one column with 16 px padding, the hero art zone is above the text, the stats strip is a two-column grid with the breakdown on its own row, the ledger defaults to 3 months, and interactive targets are at least 44 px.
  - Green: add the media queries.
  - Check: `npm --prefix web run test -- dashboard-layout`, then `npm --prefix web run build`.
  - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6_

- [ ] 67. **T65 Grimoire responsive layout**
  - Files: `web/src/lib/grimoire/grimoire-layout.css` (new), `web/src/lib/grimoire/grimoire-layout.test.ts` (new), `web/src/lib/grimoire/GrimoireSidebar.svelte`.
  - Red: CSS-text tests. Sidebar 228 px at 1280+ and 208 px at 1024–1279. At 768–1023 the sidebar sits in a `<details>` above the list. Below 768 the toolbar and chips wrap, and each row becomes status plus title with the difficulty under the title.
  - Green: add the media queries and the `<details>` wrapper.
  - Check: `npm --prefix web run test -- grimoire-layout GrimoireSidebar`, then `npm --prefix web run build`.
  - _Requirements: 20.1, 20.2, 20.3, 20.4_

- [ ] 68. **T66 No horizontal page scroll**
  - Files: `web/src/lib/dashboard/dashboard-layout.css`, `web/src/lib/grimoire/grimoire-layout.css`, `web/src/lib/dashboard/CandleLedger.svelte`, `web/src/lib/dashboard/dashboard-layout.test.ts`.
  - Red: CSS-text test asserts the ledger grid wrapper has `overflow-x: auto` (the scroll stays inside its panel) and no page element overflows at 390 px. A component test asserts range changes do not widen the page.
  - Green: add the wrapper overflow and any `min-width: 0` needed for the grid.
  - Check: `npm --prefix web run test -- dashboard-layout`, then `npm --prefix web run build`.
  - _Requirements: 20.7, 12.2_

---

### Wave 8: accessibility, reduced motion and guards

- [ ] 69. **T67 Source guard for both pages**
  - Files: `web/src/lib/guards/page-source.test.ts` (new).
  - Red: the test scans `web/src/lib/{dashboard,grimoire,scene,catalogue,familiar/dashboard-familiar.ts}` and the two routes. It fails on raw hex colours other than `#0d1214` and `rgb(190 208 245)`, on `<video>`, `.webm`, `.mp4`, a GSAP import outside `familiar/`, `font-wordmark` outside the header and shell, and the mockup strings "18 / 200", "The Calm Gaps", "6 days" and "41 nights" outside test files.
  - Green: fix any violation the scan finds in the page code.
  - Check: `npm --prefix web run test -- page-source`, then `npm --prefix web run check`.
  - _Requirements: 1.5, 2.1, 3.1, 5.9, 22.2, 22.3_

- [ ] 70. **T68 CSS motion guard**
  - Files: `web/src/lib/guards/css-motion.test.ts` (new).
  - Red: reads every CSS file under `web/src/lib/{dashboard,grimoire,scene}` and asserts keyframes touch only allowed properties, fog durations are at least 12 s, wraith 8 s with 6–10 px, bob 5 s with at most 4 px, lantern 6 s with at most 2°, candle glow 4 s, and `will-change` appears only on animated selectors.
  - Green: fix any CSS that breaks a rule.
  - Check: `npm --prefix web run test -- css-motion`, then `npm --prefix web run build`.
  - _Requirements: 6.1, 6.2, 6.3, 6.5, 6.6, 6.9, 22.3_

- [ ] 71. **T69 Contrast table**
  - Files: `web/src/lib/design/contrast.ts` (new), `web/src/lib/design/contrast.test.ts` (new).
  - Red: a table test of `contrastRatio(a, b)` for the token pairs in design "Contrast tokens", against the values in `docs/palette.md`. It asserts each text pair is at least 4.5:1, large text and control boundaries at least 3:1, and `--border` and `--border-strong` are not used for controls.
  - Green: implement the WCAG relative-luminance helper.
  - Check: `npm --prefix web run test -- contrast`, then `npm --prefix web run check`.
  - _Requirements: 3.2, 3.3, 3.4_

- [ ] 72. **T70 Focus, keyboard and live-region audit**
  - Files: `web/src/lib/guards/a11y-audit.test.ts` (new).
  - Red: component-level audit. Every interactive element on both pages has the `.focus-candle` class. Only three live regions exist: the new Latest_Result announcement, the Grimoire count, and load errors. No animation frame is announced. Every informative icon has an accessible name.
  - Green: fix the markup the audit finds.
  - Check: `npm --prefix web run test -- a11y-audit`, then `npm --prefix web run check`.
  - _Requirements: 4.1, 4.2, 4.3, 4.5, 9.9_

- [ ] 73. **T71 Reduced-motion pass on both pages**
  - Files: `web/src/lib/guards/reduced-motion.test.ts` (new).
  - Red: with `matchMedia` reporting reduced motion, the dashboard and Grimoire render with no running decorative loop (scene, wraith, lantern, candle glow, bob), no `.react` class on the Familiar, the static still shown with its status text, and the heatmap cells unchanged. The skeleton has no shimmer.
  - Green: fix any loop that still runs.
  - Check: `npm --prefix web run test -- reduced-motion`, then `npm --prefix web run build`.
  - _Requirements: 7.1, 7.2, 7.3, 23.2_

- [ ] 74. **T72 E2E and axe checks**
  - Files: `web/e2e/dashboard.spec.js`, `web/e2e/grimoire.spec.js` (new), `web/e2e/a11y.spec.js`.
  - Red: Playwright specs. Both pages have no horizontal scroll at 390, 1024 and 1440 (`scrollWidth <= innerWidth`). Keyboard tab order runs hero, strip, ledger, submissions. Arrow keys move ledger focus. "/" focuses search. Reduced motion has no running `.scene` animations (`document.getAnimations()`). Axe runs on both pages in loading, ready, empty and error states.
  - Green: fix the failures the specs expose.
  - Check: `npm --prefix web run e2e`. This needs the local dev stack. If the stack is not available, record the blocker in `docs/kiro-log/dashboard-grimoire-v3-blockers.md` and leave the task unchecked.
  - _Requirements: 23.3, 20.7, 4.2_

- [ ] 75. **T73 Full gates**
  - Files: fixes only where a gate fails.
  - Red: run the gates in order. Check disk first with `df -h .` and `du -sh target`. If less than 20 GB is free, stop and tell Brighton.
  - Green: fix each failure in its own task-sized edit.
  - Check: `npm --prefix web run check`, `npm --prefix web run build`, `npm --prefix web run test`, then `cargo fmt --all -- --check`, `CARGO_BUILD_JOBS=4 cargo clippy --workspace --all-targets --all-features --locked -- -D warnings`, `CARGO_BUILD_JOBS=4 cargo test --workspace --all-features --locked`, and the `pg_` tests from T04–T09.
  - _Requirements: 23.4, 23.6_

---

### Wave 9: final visual verification and sign-off

- [ ] 76. **T74 Final visual verification (Opus model)**
  - Files: `docs/design-refs/dashboard-grimoire-v3/evidence/` (screenshots), `.kiro/specs/dashboard-grimoire-v3/final-evidence.md` (new).
  - Steps: start the local stack. Capture both pages at 1440×900, 1024×768 and 390×844, and a reduced-motion capture of each at 1440×900. Save them under `evidence/`. Compare each with `refs/dashboard-approved-2026-12-01.jpg`, `refs/dashboard-v3.png` and `refs/grimoire-v3.png`.
  - Write `final-evidence.md` with: the commands run and their results, each screenshot path, every intentional difference (Geist titles, "Tonight's ritual" and the problem title on two lines, real data, no row description, no "NEW" badge, no "due tomorrow", no raven, neutral difficulty colours, one near bat, Creepster only for the wordmark), and any defect found with its requirement number.
  - Check: the screenshots exist, and `final-evidence.md` lists every requirement in 23.5.
  - If the local stack cannot run, write the blocker and the reason into `final-evidence.md` and do not tick the task.
  - _Requirements: 23.5_

- [ ] 77. **H03 HUMAN: review `final-evidence.md` and decide**
  - Brighton reviews the screenshots and differences, then approves or lists fixes. Approved fixes become new tasks in a follow-up spec.
  - _Requirements: 23.5, 22.1_

---

## Task Dependency Graph

Waves run in order. Inside a wave, tasks run in the order written, and each one depends on the tasks before it in the same wave.

```json
{
  "waves": [
    { "wave": 0, "tasks": ["1", "2"] },
    { "wave": 1, "tasks": ["3", "4"] },
    { "wave": 2, "tasks": ["5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16"] },
    { "wave": 3, "tasks": ["17", "18", "19", "20", "21", "22", "23", "24", "25", "26", "27"] },
    { "wave": 4, "tasks": ["28", "29", "30", "31", "32", "33", "34"] },
    { "wave": 5, "tasks": ["35", "36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46", "47", "48", "49"] },
    { "wave": 6, "tasks": ["50", "51", "52", "53", "54", "55", "56", "57", "58", "59", "60", "61", "62", "63", "64", "65"] },
    { "wave": 7, "tasks": ["66", "67", "68"] },
    { "wave": 8, "tasks": ["69", "70", "71", "72", "73", "74", "75"] },
    { "wave": 9, "tasks": ["76", "77"] }
  ]
}
```

```mermaid
flowchart LR
  W0[Wave 0: H01, H02] --> W1[Wave 1: T01-T02]
  W1 --> W2[Wave 2: T03-T14 data and API]
  W2 --> W3[Wave 3: T15-T25 scene and motion]
  W3 --> W4[Wave 4: T26-T32 familiar and hero]
  W4 --> W5[Wave 5: T33-T47 dashboard sections]
  W2 --> W6[Wave 6: T48-T63 Grimoire]
  W3 --> W6
  W5 --> W7[Wave 7: T64-T66 responsive]
  W6 --> W7
  W7 --> W8[Wave 8: T67-T73 a11y and guards]
  W8 --> W9[Wave 9: T74 Opus verification, H03]
```

- Wave 0 (H01, H02) blocks T11 (needs H02) and every task that picks a default from an open question.
- Wave 1 (T01, T02) has no dependencies.
- Wave 2 (T03–T14) depends on Wave 1 for tokens only. T03→T04→T05→T06 and T07→T08 are server chains. T09 is independent of T03–T08. T10→T11→T12→T13→T14 are web chains, with T10 needing T03–T08 field names.
- Wave 3 (T15–T25) needs T14 only for `summariseActivity`. Chain: T15→T16→T17→T18→T19→T20→T21→T22; T23, T24 and T25 are independent of each other.
- Wave 4 (T26–T32) needs Wave 3. T26→T27; T26→T28→T29→T30→T31→T32.
- Wave 5 (T33–T47) needs Waves 2 and 4. T33→T34; T35→T36; T35→T37→T38→T39→T40; T41, T42, T43 and T44 are independent; T45 needs T38–T40; T46 needs T29, T24, T38, T41–T44; T47 needs T46 and T25.
- Wave 6 (T48–T63) needs T12 and Wave 3. T48→T49→T50→T51→T52; T53→T54; T55 is independent; T56 needs T17, T19; T57 needs T55; T58 needs T51; T59 needs T31 and T55; T60 needs T49 and T53; T61 needs T25 and T60; T62 needs T56–T61; T63 needs T62.
- Wave 7 (T64–T66) needs Waves 5 and 6.
- Wave 8 (T67–T73) needs Waves 1–7. T73 is the last gate before Wave 9.
- Wave 9 (T74, H03) needs everything. T74 is for the Opus model.

## Deferred after 5 Dec

These items are out of scope for this spec and must not be built before 5 Dec 2026. They have no tasks here.

- Draggable dividers.
- The mobile tabbed workspace.
- Persisted filters (the Grimoire filter state is not kept across visits or after returning from a workspace).
- An atmospheric-animations on/off setting.
- The workspace page `/problems/[slug]`, which is out of scope for this spec.
