# Requirements Document

## Introduction

This spec rebuilds the problem workspace (`/problems/[slug]`) to the approved v3 look. The page has three columns: the **Problem_Pane** (Spell, Hints and Submissions tabs, constraints listed once, and an art band at the foot), the **Editor_Column** (toolbar, lazy Monaco editor, the run pipeline and the results tabs), and the **Familiar_Rail** (a moonlit scene with the Familiar, the complexity meter and the Ghost Engine card). The costume is visible again: painted art has its own stage, and text sits on solid surfaces. Every value on the page comes from a real API field or a real run event.

The authoritative source is `docs/design-refs/workspace-v3/BRIEF.md`. Where the brief conflicts with a reference, the brief wins. Other sources:

- `docs/design-refs/workspace-v3/refs/workspace-v3.png`: the approved 1440×900 mockup. Its sample code, test rows, timings, Familiar speech, complexity guesses and the "O(1) space" line are illustrative only.
- `docs/design-refs/workspace-v3/refs/refinement-review-2026-12-01.md`, items 1–3 (contrast, type, motion), 9 (space allocation), 10 (execution feedback and exceptional states), 11 (responsive) and 12 (shared components). Item 9's draggable dividers and item 11's mobile tabbed workspace are deferred by the brief.
- `docs/design-refs/workspace-v3/refs/v3-design-notes-2026-12-01.md`: v3 rationale. Its timer-driven Familiar reactions and Creepster page titles are superseded.
- `web/static/art/scene/ANIMATION-NOTES.md`: scene layer z-order, positions, keyframes and the reduced-motion still composition.
- `.kiro/steering/workspace-v3.md`, `.kiro/steering/frontend.md`, `docs/palette.md`, `web/src/app.css`, the Impeccable skill, and Brighton's standing decisions (official art, approved Familiar mood stills, no faked moods, calm IDE).
- History only, not edited: `.kiro/specs/ide-workspace/`, `.kiro/specs/workspace-performance-costume/`, `.kiro/specs/run-lifecycle/`, `.kiro/specs/efficiency-familiar/`, `.kiro/specs/hints/`. This spec supersedes their visual layout and keeps their data contracts, safety rules (plain-text output, hidden-test redaction, measured-only mood) and keyboard shortcuts.

### Scope

In scope: the `/problems/[slug]` route and the components it renders under `web/src/lib/workspace/`, `web/src/lib/editor/`, `web/src/lib/familiar/` and `web/src/lib/ghost/`; workspace-specific extensions of the spec-1 shared modules; and at most one additive, backward-compatible server extension (Requirement 28), only if Brighton approves it.

Out of scope: see Requirement 29.

### Dependency on spec 1 (`dashboard-grimoire-v3`)

Spec 1 is on branch `dashboard-grimoire-v3` and is not merged. Its spec is read from `/mnt/c/Users/Brighton/Downloads/Personal Projects/Counterspell/.kiro/specs/dashboard-grimoire-v3/`. This spec uses the modules below by their spec-1 names and never copies them. Where the workspace needs more, this spec adds an **extension** to the same module (named in the table), not a parallel file.

| Spec-1 module | Spec-1 task | Used here for | Extension needed here |
|---|---|---|---|
| Type scale and focus classes, `web/src/lib/design/page-type.css` (`.type-page-title`, `.type-featured-title`, `.type-section`, `.type-body`, `.type-supporting`, `.type-code`, `.focus-candle`) | T01 | All workspace text and focus rings | None |
| Motion core `loopsRunning`, `reactionAllowed` (`web/src/lib/motion/motion-core.ts`) | T15 | Gating every Decorative_Loop and the Familiar_Reaction | None |
| Motion controller `createMotion` (`web/src/lib/motion/motion.svelte.ts`) | T16 | Reduced motion, `document.hidden` and off-screen pausing | None |
| Scene layer table `SCENE_LAYERS` (`web/src/lib/scene/layers.ts`) | T17 | Rail scene and art band | None |
| `SceneStage.svelte` with variants `hero` and `band` (`web/src/lib/scene/`) | T18–T22 | Rail scene and art band | **Yes**: a `rail` crop variant (portrait art zone) and a `foot` crop variant (graves and fog only) with their anchors and masks; a `still` prop that renders the reduced-motion composition with motion off |
| Bats (one near, one distant) | T21 | Rail scene | None |
| `Wraith.svelte` (`wraith-pale`, `wraith-green`) | T23 | Ghost Engine card | None |
| `Skeleton.svelte` (`web/src/lib/shared/`) | T25 | Every loading placeholder | None |
| Reaction decision and marker store `decideReaction`, `localStorageMarkerStore`, `markerKey` (`web/src/lib/familiar/seen-result.ts`) | T26–T27 | One reaction per run result | **Yes**: a live-result decision for the workspace (Requirement 22.6), because spec-1's rule "first visit stores and does not react" would suppress the first run's reaction |
| Candle status icons `CandleStatusIcon.svelte` and `statusIcon()` | T53 | Not used for problem status here; verdict icons need their own set | **Yes**: verdict icons (pass, fail, running, queued, ghost) drawn in the same inline-SVG style, added next to the candle icons |
| Contrast token table | design "Contrast tokens", T69 | All colour pairs | **Yes**: rows for the pipeline, verdict tags, speech bubble in the rail and the Ghost Engine card |
| Source guard and CSS motion guard | T67, T68 | Mockup-value and motion checks | **Yes**: extend both guards to the workspace files |

### Data map (what each element reads)

This map comes from reading the real code on 2 Dec 2026: `web/src/routes/problems/[slug]/{+page.js,+page.svelte}`, `web/src/lib/workspace/*`, `web/src/lib/editor/*`, `web/src/lib/runs/{api,stream,reducer,types}.ts`, `web/src/lib/familiar/*`, `web/src/lib/ghost/types.ts`, `web/src/lib/api/{types,problems,languages,hints,familiar}.ts`, `web/src/lib/submissions/*`, `crates/common/src/events.rs`, `crates/common/src/familiar/class.rs`, `crates/server/src/lib.rs` (routes), `crates/server/src/submissions/handler.rs` and `crates/server/src/hints/handlers.rs`.

"Existing" means the field or event exists today. "Derived" means the client computes it from existing fields with no new request. "Missing" means no API, event or asset provides it; the element is omitted or needs an extension that Brighton must approve.

| Area | UI element | Source | Status |
|---|---|---|---|
| Toolbar | Breadcrumb "Grimoire › {track} › {title}" | `GET /api/problems/{slug}` → `track.name`, `title`; Grimoire link `/problems` | Existing |
| Toolbar | Language picker label | `GET /api/languages` → `languages[].display_name` (parsed to `displayName`), filtered by `ProblemDetail.enabledLanguages` | Existing |
| Toolbar | Shortcut hint "Ctrl+Enter" | Fixed copy matching `shortcutFor` in `workspace/keyboard.ts` | Existing |
| Toolbar | Run samples / Submit | `POST /api/runs` `{problem, lang, code, mode}` via `startRunAction` | Existing |
| Problem pane, Spell | Title, difficulty chip, concept chips | `ProblemDetail.title`, `.difficulty`, `.concepts[].name` | Existing |
| Problem pane, Spell | Statement body (Task, Input, Output sections) | `ProblemDetail.statementMarkdown` through `parseStatement` (`workspace/statement.ts`) | Existing |
| Problem pane, Spell | Examples rows `fn(args) → expected` | `ProblemDetail.samples[].input`, `.expected` with `signature.functionName` and `signature.parameters[].name` | Derived |
| Problem pane, Spell | Constraints (once) | `ProblemDetail.constraints[]` | Existing. The statement markdown repeats them under `## Constraints` in 205 of 209 packs; see Requirement 8.5 |
| Problem pane, Spell | Signature line | `ProblemDetail.signature` | Existing |
| Problem pane, Hints | Authored ladder rungs | `POST /api/hints` `{submission_id, rung}` via `requestAuthoredHint` → `{rung, text}`; needs a finished run's id | Existing (only after a run finishes) |
| Problem pane, Hints | Previously revealed rungs after reload | `GET /api/hints?submission_id=` (server route exists; no web caller in the workspace today) | Existing server route; web caller to add |
| Problem pane, Hints | Number of rungs | none in `ProblemDetail`; the shell uses the constant `HINT_RUNGS = 4`; the server reply carries `next_rung` | Existing constant; `next_rung` is the truth for "no more rungs" |
| Problem pane, Submissions | This problem's past submissions | `GET /api/submissions` accepts only `limit` and `before`; items carry `problem_slug`, `mode`, `status`, `verdict`, `passed`, `total`, `created_at`, `finished_at` | **Missing filter**: no `problem` query parameter (Requirement 28) |
| Problem pane, art band | Pumpkin and graveyard art | `web/static/art/scene/` layers (graves, fog) and `web/static/art/familiar/jack-o-lantern-orange-192.webp` | Existing assets. The mockup's carved "{ }" pumpkin face is not an approved asset (Open question 6) |
| Problem pane, art band | "Reveal a hint" button | Same as the Hints tab; enabled only when a finished run exists | Existing |
| Pipeline | Queued | session phase `starting`/`streaming` with stream `status = 'queued'` (no event yet, or a `restarted` event) | Existing |
| Pipeline | Preparing | SSE `compiling` event → `status = 'compiling'`. The `claimed` status is never streamed | Existing |
| Pipeline | Running tests (n of m) | n: count of `test` events applied (`RunStreamState.tests.length`). m: for Run mode, `ProblemDetail.samples.length`; for Submit, no event carries the total before `done.total` | n Existing; m Derived for Run, **Missing** for Submit (Open question 2) |
| Pipeline | Judging | SSE `ghost_hunting` or `bench_start` events; complete on `done` | Existing (no dedicated "judging" event; see Requirement 14.5) |
| Pipeline | Elapsed time "1.4 s" | `GET /api/runs/{id}` → `started_at`, `finished_at` (after finish); per-test `time_ms` | Existing after finish; a live ticking clock is not a server value (Open question 3) |
| Results, Test results | Row ordinal, verdict, time | SSE `test` → `ordinal`, `verdict`, `time_ms`, `sample` | Existing |
| Results, Test results | Sample input, expected, got, stderr | SSE `test` with `sample: true` → `input`, `expected`, `got`, `stderr`; read model nests them under `detail` | Existing (samples only; hidden rows carry no detail by contract) |
| Results, Test results | Queued and Running placeholder rows | Run mode: `ProblemDetail.samples` order, ordinal `i + 1`; the judge runs tests one at a time in order (system design §5) | Derived (Open question 4) |
| Results, Test results | Final verdict, passed/total, score | SSE `done` → `verdict`, `passed`, `total`, `score`; `GET /api/runs/{id}` → `verdict`, `passed`, `total`, `score`, `status` | Existing |
| Results, Console | Compile output, stderr | SSE `done.compile_output`; sample `stderr`; `buildConsoleEntries` | Existing |
| Results, Efficiency | Bench sizes and points | SSE `bench_start` → sizes; `bench_point` → `n`, `median_ns` | Existing |
| Results, Efficiency | Measured class, confidence, reference, ratio | SSE `complexity` → `class`, `confidence`, `reference`, `ratio_vs_baseline` | Existing |
| Results, Ghost hunt | Shrink steps, ghost, autopsy | SSE `shrink_step`, `ghost` (`GhostView`: `kind`, `input`, `expected`, `got`, `explanation`, `budgetExhausted`, `shrink`, `provenance`, `autopsy`) | Existing |
| Results | Run failures | SSE `error` → `code`, `message`; `ApiRequestError` (`code`, `message`, `retryAfterSeconds`) from `POST /api/runs`; `StreamFailure`; `GET /api/runs/{id}` failure | Existing |
| Rail | Scene (moon, fog, graves, bats) | `web/static/art/scene/` via spec-1 `SceneStage` | Existing assets; `rail` variant is an extension |
| Rail | Familiar mood still | SSE `familiar` → `mood` (1–5), `reason`, `layer: 'measured'`; approved stills `web/static/art/familiar/moods/familiar-{1-furious…5-laughing}.webp` | Existing |
| Rail | Familiar before any measured mood | `web/static/art/familiar/jack-o-lantern-orange-192.webp` | Existing |
| Rail | Speech bubble | `POST /api/runs/{id}/familiar-hint` via `requestSpeechOnce` → `source` (`ai` or measured summary), `body`, `sent_to_provider`; label "AI hint" or "Measured summary" | Existing |
| Rail | Mute / Hide | `GET` and `PATCH /api/me/familiar` via `loadPreferences`, `savePreferences` (`muted`, `hidden`, `speech`) | Existing |
| Rail | "Judges your measured runtime, not your style." | Fixed product copy (not data) | Existing copy |
| Rail | Complexity meter fill and reference mark | SSE `complexity.class` and `.reference`, on the class order `1, log n, n, n log n, n^2, n^3, 2^n` from `crates/common/src/familiar/class.rs` | Existing |
| Rail | "Guess so far: O(n) time" | Client heuristic in `familiar/guess/` (`GuessBubble`, `heuristics.ts`); a labelled guess, never a measurement | Existing (stretch FAM-2 code already mounted) |
| Rail | "O(1) space" | none; no event, field or heuristic measures space | **Missing**. Omitted |
| Rail | Ghost Engine card state | Run mode, stream `status`, `ghost_hunting`, `ghost`, terminal `done.verdict` | Existing |
| Rail | Ghost Engine wraith | `web/static/art/creatures/wraith-pale.webp` via spec-1 `Wraith` | Existing |
| Global | Top navigation bar | App layout (not this page) | Out of scope |

## Glossary

- **Workspace_Page**: the SvelteKit route `/problems/[slug]` and the components it renders for one problem.
- **Problem_API**: `GET /api/problems/{slug}`, parsed by `parseProblemDetail` into `ProblemDetail`.
- **Languages_API**: `GET /api/languages`, parsed into `LanguageSummary[]`.
- **Run_API**: `POST /api/runs`, `POST /api/runs/ghost`, `GET /api/runs/{id}` and `GET /api/runs/{id}/events` (SSE) in `crates/server/src/runs/`.
- **Run_Event**: one public SSE event from the Run_API, one of `compiling`, `test`, `ghost_hunting`, `shrink_step`, `ghost`, `bench_start`, `bench_point`, `complexity`, `familiar`, `restarted`, `done`, `error` (`crates/common/src/events.rs`), persisted in `run_events` and replayed by sequence number.
- **Run_Session**: the controller in `web/src/lib/workspace/run-session.ts` with phases `idle`, `starting`, `streaming`, `loading`, `finished`, `failed`.
- **Stream_State**: `RunStreamState` from `web/src/lib/runs/reducer.ts`, built only by applying Run_Events in sequence order.
- **Run_View**: the read model from `GET /api/runs/{id}` (`RunView`).
- **Hints_API**: `POST /api/hints` and `GET /api/hints?submission_id=` in `crates/server/src/hints/handlers.rs`.
- **Submissions_API**: `GET /api/submissions` in `crates/server/src/submissions/`.
- **Speech_API**: `POST /api/runs/{id}/familiar-hint`.
- **Prefs_API**: `GET` and `PATCH /api/me/familiar`.
- **Problem_Pane**: the left column with the Spell, Hints and Submissions tabs and the Art_Band.
- **Editor_Column**: the middle column with the Toolbar, the editor, the Pipeline and the Results_Tabs.
- **Familiar_Rail**: the right column with the Rail_Scene, the Familiar, the Complexity_Meter and the Ghost_Engine_Card.
- **Toolbar**: the row above the columns with the breadcrumb, language picker, shortcut hint, Run samples and Submit buttons.
- **Pipeline**: the four-step run status bar (Queued, Preparing, Running tests, Judging) above the Results_Tabs.
- **Results_Tabs**: the tab set Test results, Console, Efficiency and Ghost hunt.
- **Art_Band**: the art zone at the foot of the Problem_Pane, with the "Reveal a hint" button.
- **Rail_Scene**: the moonlit scene at the top of the Familiar_Rail, built with spec-1 `SceneStage`.
- **Familiar**: the jack-o'-lantern mascot drawn from approved art in `web/static/art/familiar/`, using the existing code in `web/src/lib/familiar/`.
- **Measured_Mood**: the `mood` value of the latest `familiar` Run_Event of the current run.
- **Familiar_Reaction**: one non-repeating 800–1200 ms animation of the Familiar.
- **Reaction_Marker**: the id of the last run for which a Familiar_Reaction played, kept by the spec-1 marker store.
- **Complexity_Meter**: the scale in the Familiar_Rail that marks the measured class and the reference class.
- **Ghost_Engine_Card**: the card in the Familiar_Rail that reports the ghost search state.
- **Editor_Skeleton**: the placeholder with the editor's final shape (toolbar strip, line-number gutter, line bars) shown until Monaco is ready.
- **Draft_Store**: the per-problem, per-language local drafts in `web/src/lib/editor/draft-store.ts` and `workspace/editor-session.ts`.
- **Decorative_Loop**: any continuously repeating animation that conveys no information (fog, trees, smoke, bats, moon glow, wraith float, Familiar idle bob).
- **Reduced_Motion**: the browser state where `prefers-reduced-motion: reduce` matches.
- **Type_Scale**: the spec-1 type classes: page title 32/40, featured 28/36, section 18/26 (600), body 15/24, supporting 13/20, code 14/22 (size/line height in px).
- **Steel_Night_Tokens**: the semantic CSS variables in `web/src/app.css` defined by `docs/palette.md`.
- **Viewport_Classes**: wide (≥ 1280 px), standard (1024–1279 px), tablet (768–1023 px) and mobile (< 768 px) viewport widths.
- **Fixture**: test data labelled as such and kept only in test files.

## Requirements

### Requirement 1: Ordering gate on spec 1

**User Story:** As Brighton, I want this spec to build on the merged spec-1 shared modules, so that the workspace and the dashboard share one motion, scene, type and Familiar system instead of two copies.

#### Acceptance Criteria

1. THE first task of this spec SHALL be a HUMAN gate that requires the spec-1 shared-module tasks (T01, T15–T27) to be merged into `main` with Brighton's yes, and this branch to be rebased on that `main`.
2. WHILE the gate in criterion 1 is open, THE implementation SHALL start only tasks that import no spec-1 module.
3. THE implementation SHALL import spec-1 modules from their spec-1 paths and SHALL add workspace needs as extensions of those modules, as listed in the dependency table.
4. IF a spec-1 module named in the dependency table is absent from `main` when a dependent task starts, THEN THE implementation SHALL stop that task and record the gap in `docs/kiro-log/workspace-v3-blockers.md`.

### Requirement 2: Real data only

**User Story:** As a learner, I want every value in the workspace to be true, so that I can trust what the run results, the Familiar and the Ghost Engine tell me.

#### Acceptance Criteria

1. THE Workspace_Page SHALL render problem content, test rows, verdicts, counts, timings, pipeline steps, moods, complexity classes, ghost inputs, hints and submission history only from the sources listed in the data map, or from values derived from those sources as the data map states.
2. THE Workspace_Page SHALL advance the Pipeline and add or change test rows only when the Run_Session publishes a new Stream_State or Run_View.
3. THE Workspace_Page SHALL show a complexity class, confidence or reference only from a `complexity` Run_Event, and SHALL show a mood still other than the neutral body only from a `familiar` Run_Event.
4. IF a data source an element needs is absent or marked Missing in the data map, THEN THE Workspace_Page SHALL omit that element or show the element's empty state.
5. THE production build SHALL contain no mockup sample values (for example `calm_gaps`, "The Calm Gaps", "Two passes in", "1.4 s", "Running tests (2 of 3)", "O(1) space") in workspace components; Fixtures SHALL live only in test files.
6. THE Workspace_Page SHALL build every status sentence from templates filled only with values from the data map sources.
7. IF a response or Run_Event fails contract parsing, THEN THE Workspace_Page SHALL show the error state of the affected component and SHALL NOT render partial guessed values.

### Requirement 3: Typography

**User Story:** As a learner, I want a calm, readable type hierarchy, so that I can read the statement and scan results quickly.

#### Acceptance Criteria

1. THE Workspace_Page SHALL use the `--font-wordmark` (Creepster) family only for the COUNTERSPELL wordmark in the app shell.
2. THE Problem_Pane SHALL render the problem title in Geist weight 600 at the Type_Scale section or featured size chosen in design, and statement body text at 15/24 px in Geist.
3. THE Workspace_Page SHALL render tab labels, buttons, headings and labels in Geist, with headings at weight 600.
4. THE Workspace_Page SHALL render code, sample values, test inputs and outputs, timings, counts and complexity classes in JetBrains Mono, with code at 14/22 px.
5. THE Workspace_Page SHALL use uppercase text only for small status tags (for example PASSED, RUNNING, QUEUED) and small section labels.

### Requirement 4: Palette, contrast and focus

**User Story:** As a learner with low vision, I want readable text and visible controls, so that the costume never costs me legibility.

#### Acceptance Criteria

1. THE Workspace_Page SHALL use only Steel_Night_Tokens for colour, except the scene placeholder `#0d1214` and moon glow `rgb(190 208 245)` named in `ANIMATION-NOTES.md`, and the Monaco "Crypt" theme values in `web/src/lib/editor/crypt-theme.ts`.
2. THE Workspace_Page SHALL meet a contrast ratio of at least 4.5:1 for normal text, at least 3:1 for large text, and at least 3:1 for essential control boundaries and status indicators, measured against the opaque surface behind them.
3. THE Workspace_Page SHALL place every block of text, every row, every tooltip and every control on an opaque Steel_Night surface, with no painted art and no reduced-opacity layer behind the text.
4. THE Workspace_Page SHALL render primary buttons (Submit) with an `--accent-candle` background and `--bg` text.
5. THE Workspace_Page SHALL use `--success` colours only for passed tests and accepted runs, and `--danger` colours only for failures and errors.
6. THE Workspace_Page SHALL convey test verdicts, run outcomes, pipeline step state, selected tabs and difficulty with text or an icon shape in addition to colour.
7. THE Workspace_Page SHALL show the spec-1 `.focus-candle` outline (2 px `--focus`, 3 px offset) on every focused interactive element, including tabs, test rows that expand, the language picker and the Familiar controls.
8. THE Problem_Pane SHALL show the difficulty chip with a text label and the neutral difficulty tokens decided in spec 1 (moss, candle, steel), and SHALL NOT colour Hard with `--danger`.

### Requirement 5: Wide layout

**User Story:** As a learner on a desktop, I want the statement, my code and the Familiar side by side, so that I can work without switching views.

#### Acceptance Criteria

1. WHILE the viewport is wide, THE Workspace_Page SHALL show the Toolbar above three columns in this order: Problem_Pane, Editor_Column, Familiar_Rail.
2. WHILE the viewport is 1440×900, THE Workspace_Page SHALL give the Problem_Pane about 420 px, the Familiar_Rail about 300 px, and the Editor_Column the remaining width, with no page-level vertical scroll; each column SHALL scroll inside itself.
3. THE Problem_Pane SHALL list the Spell, Hints and Submissions tabs at its top, with Spell selected on load.
4. THE Editor_Column SHALL stack the editor, the Pipeline and the Results_Tabs, with Test results selected on load.
5. THE Familiar_Rail SHALL stack the Rail_Scene, the Familiar panel (heading, Mute and Hide controls, description, Complexity_Meter, guess line) and the Ghost_Engine_Card.
6. THE Art_Band SHALL take only the space left below the Spell tab content, and SHALL shrink or hide before it reduces the space needed to read the statement, examples and constraints.
7. THE Workspace_Page SHALL place no painted art and no Decorative_Loop behind the editor, the Pipeline or the Results_Tabs.

### Requirement 6: Responsive layout

**User Story:** As a learner on a smaller screen, I want a layout that still works, so that I can practise on a laptop or tablet.

#### Acceptance Criteria

1. WHILE the viewport is standard, THE Workspace_Page SHALL keep three columns with a compact Familiar_Rail (narrower width, smaller Rail_Scene, Ghost_Engine_Card text kept).
2. WHILE the viewport is tablet, THE Workspace_Page SHALL show the Problem_Pane and the Editor_Column side by side and SHALL place the Familiar_Rail content below the Editor_Column.
3. WHILE the viewport is mobile, THE Workspace_Page SHALL stack the Problem_Pane, the Editor_Column and the Familiar_Rail in one column with 16 px page padding and interactive targets of at least 44×44 px.
4. WHILE the viewport is mobile, THE Workspace_Page SHALL keep Run samples and Submit reachable in a bar fixed to the bottom of the viewport that respects the device safe area.
5. WHEN the layout changes between Viewport_Classes, THE Workspace_Page SHALL keep the editor contents, the selected language, the current run and the selected tabs.
6. THE Workspace_Page SHALL show no horizontal page scrolling at 390 px, 1024 px and 1440 px viewport widths.

### Requirement 7: Page loading and errors

**User Story:** As a learner, I want the workspace to show what it is doing while it loads, so that I am never left with a blank page.

#### Acceptance Criteria

1. WHILE the Problem_API and Languages_API requests are in flight, THE Workspace_Page SHALL show Skeletons (spec-1 `Skeleton`) in the final boxes of the Toolbar, the Problem_Pane, the Editor_Skeleton and the Familiar_Rail.
2. IF the Problem_API returns 404, THEN THE Workspace_Page SHALL show a themed "spell not found" state with a link to `/problems`.
3. IF the Problem_API or Languages_API request fails for a network, server or contract reason, THEN THE Workspace_Page SHALL show a themed error in plain text and a "Try again" button that repeats both requests.
4. WHEN the slug changes, THE Workspace_Page SHALL cancel the older requests and show the loading state for the new slug.
5. IF the problem has no language that is both enabled and listed by the Languages_API, THEN THE Editor_Column SHALL show the empty state "No language is enabled for this spell" and SHALL disable Run samples and Submit.

### Requirement 8: Spell tab

**User Story:** As a learner, I want a clear statement with examples and constraints shown once, so that I can start coding immediately.

#### Acceptance Criteria

1. THE Spell tab SHALL show the problem title, a difficulty chip, one chip per concept from `ProblemDetail.concepts`, and the statement blocks from `ProblemDetail.statementMarkdown` rendered as text through `parseStatement`.
2. THE Spell tab SHALL render every statement, sample and constraint value as plain text, with no HTML from the server or a pack reaching the DOM.
3. THE Spell tab SHALL show each sample from `ProblemDetail.samples` as one row in the form `functionName(arguments) → expected`, built from `signature.functionName`, `signature.parameters` and the sample's `input` and `expected` JSON values.
4. THE Spell tab SHALL show each entry of `ProblemDetail.constraints` once, under one "Constraints" heading, in JetBrains Mono.
5. WHERE `ProblemDetail.constraints` is non-empty, THE Spell tab SHALL omit the statement's own `Constraints` section, and WHERE `ProblemDetail.samples` is non-empty, THE Spell tab SHALL omit the statement's own `Examples` section, so that each appears once.
6. WHEN `ProblemDetail.samples` is empty, THE Spell tab SHALL keep the statement's own `Examples` section, or show "No examples are published for this spell" when the statement has none.
7. THE Spell tab SHALL show the function signature from `ProblemDetail.signature` in JetBrains Mono.
8. THE Spell tab SHALL keep statement text at 15/24 px with a line length that fits the Problem_Pane without horizontal scroll; long code values SHALL wrap or scroll inside their own box.

### Requirement 9: Art band

**User Story:** As a learner, I want the graveyard art at the foot of the problem pane, so that the page feels like Counterspell without the art getting in the way of reading.

#### Acceptance Criteria

1. THE Art_Band SHALL show the spec-1 `SceneStage` in the `foot` extension variant (graves and fog layers) with the approved jack-o'-lantern still from `web/static/art/familiar/`, faded into the opaque pane surface by a mask before any text.
2. THE Art_Band SHALL show a "Reveal a hint" button on an opaque surface inside the band.
3. WHEN the learner activates "Reveal a hint" and a finished run exists, THE Workspace_Page SHALL select the Hints tab and request the next authored rung (Requirement 10.3).
4. WHILE no finished run exists, THE "Reveal a hint" button SHALL be disabled with the accessible description "Run or submit once to unlock hints".
5. THE Art_Band SHALL run at most one Decorative_Loop group (the fog drift), gated by the spec-1 motion controller.
6. IF an Art_Band image fails to load, THEN THE Art_Band SHALL keep the placeholder colour and the "Reveal a hint" button usable.

### Requirement 10: Hints tab

**User Story:** As a stuck learner, I want graded hints one rung at a time, so that I get unstuck without being handed the solution.

#### Acceptance Criteria

1. WHILE no run of this page has finished, THE Hints tab SHALL show the empty state "Run or submit once to unlock hints" with no request to the Hints_API.
2. WHEN a run finishes, THE Hints tab SHALL start a ladder for that run's id and SHALL request `GET /api/hints?submission_id={id}` once to show rungs already revealed for that run.
3. WHEN the learner asks for the next hint, THE Hints tab SHALL send `POST /api/hints` with that run's id and the next rung, and SHALL show the returned text only when the reply's `rung` equals the requested rung.
4. WHILE a hint request is in flight, THE Hints tab SHALL show a Skeleton line in place of the pending rung and SHALL disable the next-hint control.
5. IF a hint request fails, THEN THE Hints tab SHALL show the fixed line "This hint could not be loaded. Try again." with a retry control, and SHALL keep earlier rungs visible.
6. WHEN the Hints_API reports `next_rung` as null, THE Hints tab SHALL show that every hint for this spell is revealed and SHALL disable the next-hint control.
7. IF the Hints_API returns 401, THEN THE Hints tab SHALL show a sign-in link that returns to this page.
8. THE Hints tab SHALL render hint text as plain text.

### Requirement 11: Submissions tab

**User Story:** As a learner, I want to see my earlier submissions for this spell, so that I can see how my attempts went.

#### Acceptance Criteria

1. WHERE the Submissions_API supports the `problem` filter of Requirement 28, THE Submissions tab SHALL request `GET /api/submissions?problem={slug}` when the tab is first selected.
2. THE Submissions tab SHALL list each returned item with its mode (Run or Submit), the verdict in words with a verdict icon, `passed`/`total` when present, the language, and `finished_at` or `created_at`.
3. WHILE the request is in flight, THE Submissions tab SHALL show Skeleton rows matching the final row layout.
4. WHEN the response holds no items, THE Submissions tab SHALL show the sleeping-Familiar empty state "No submissions for this spell yet" with an invitation to run code.
5. IF the request fails, THEN THE Submissions tab SHALL show a themed error in plain text and a "Try again" button.
6. IF the Submissions_API returns 401, THEN THE Submissions tab SHALL show a sign-in link that returns to this page.
7. WHERE `next_cursor` is present, THE Submissions tab SHALL show a "Load older" control that requests the next page with `before={next_cursor}`.
8. WHEN a run of this page finishes, THE Submissions tab SHALL refresh its list on its next display.
9. IF the `problem` filter of Requirement 28 is not approved, THEN THE Submissions tab SHALL show the learner's history link `/dashboard/submissions` in place of the list and SHALL NOT filter pages on the client.

### Requirement 12: Toolbar and run controls

**User Story:** As a learner, I want the language, Run and Submit controls in one place with keyboard shortcuts, so that I can run my code quickly.

#### Acceptance Criteria

1. THE Toolbar SHALL show a breadcrumb with a link to `/problems` labelled "Grimoire", the track name and the problem title.
2. THE Toolbar SHALL offer only languages that appear in both the Languages_API list and `ProblemDetail.enabledLanguages`, labelled with `displayName`.
3. WHEN the learner switches language, THE Workspace_Page SHALL keep each language's draft separately through the Draft_Store.
4. WHEN the learner presses Ctrl+Enter or Cmd+Enter, THE Workspace_Page SHALL start a Run of the samples; WHEN the learner presses Ctrl+Shift+Enter or Cmd+Shift+Enter, THE Workspace_Page SHALL start a Submit, using `shortcutFor` in `workspace/keyboard.ts`.
5. THE Toolbar SHALL show the shortcut hint as text next to the buttons and SHALL expose both shortcuts through `aria-keyshortcuts` on the buttons.
6. WHILE a run is in progress, THE Toolbar SHALL disable Run samples and Submit and SHALL ignore the shortcuts.
7. IF the source is larger than the selected language's `maxSourceBytes`, THEN THE Toolbar SHALL disable Run samples and Submit and SHALL state the limit and the actual size in bytes.
8. WHILE the editor is not ready (Requirement 13), THE Toolbar SHALL disable Run samples and Submit with the accessible description "The editor is still loading".

### Requirement 13: Editor loading and failure

**User Story:** As a learner on a slow connection, I want to read the problem while the editor loads and never lose my code, so that a slow or failed editor load does not cost me work.

#### Acceptance Criteria

1. THE Editor_Column SHALL load Monaco lazily through `web/src/lib/editor/monaco-loader.ts` after the problem content is rendered.
2. WHILE Monaco loads, THE Editor_Column SHALL show the Editor_Skeleton in the editor's final box (toolbar strip, line-number gutter and line bars), so that Monaco's arrival causes no layout shift.
3. WHILE Monaco loads, THE Problem_Pane SHALL be readable and its tabs operable.
4. WHEN Monaco is ready, THE Editor_Column SHALL show the learner's draft for the selected language from the Draft_Store, or the starter from `ProblemDetail.starters` when no draft exists, in the "Crypt" theme.
5. IF Monaco fails to load, THEN THE Editor_Column SHALL show a themed error in plain text in the editor's box with a "Try again" button that repeats the load.
6. IF Monaco fails to load, THEN THE Draft_Store SHALL keep the learner's saved source unchanged, and a successful retry SHALL show that source.
7. THE Editor_Column SHALL show the Draft_Store save status in plain text ("Saving draft…", "Draft saved in this browser.", or the failure line).
8. THE Editor_Column SHALL keep the editor background free of art and animation.

### Requirement 14: Run pipeline

**User Story:** As a learner, I want to see which stage my run is in, so that a slow run is never a mystery and never a fake progress bar.

#### Acceptance Criteria

1. WHILE the Run_Session phase is `idle` and no run has finished, THE Pipeline SHALL show its four steps (Queued, Preparing, Running tests, Judging) as inactive with the line "No run yet".
2. WHEN `POST /api/runs` is sent, THE Pipeline SHALL mark Queued active, and SHALL keep Queued active until the first Run_Event other than `restarted` arrives.
3. WHEN a `compiling` Run_Event arrives, THE Pipeline SHALL mark Queued complete and Preparing active.
4. WHEN the first `test` Run_Event arrives, THE Pipeline SHALL mark Preparing complete and Running tests active, with the label "Running tests (n of m)" where n is the number of test rows in the Stream_State and m is `ProblemDetail.samples.length` for a Run; for a Submit, THE Pipeline SHALL show "Running tests (n of m)" only when m comes from a server value, and "Running tests (n done)" otherwise.
5. WHEN a `ghost_hunting` or `bench_start` Run_Event arrives, THE Pipeline SHALL mark Running tests complete and Judging active.
6. WHEN a `done` Run_Event arrives, THE Pipeline SHALL mark every step reached as complete, and SHALL mark Judging complete without having shown it active when neither a `ghost_hunting` nor a `bench_start` event arrived.
7. WHEN an `error` Run_Event arrives, THE Pipeline SHALL mark the active step as stopped with a stop icon and the plain-text outcome from `runOutcomeLabel`.
8. WHEN a `restarted` Run_Event arrives, THE Pipeline SHALL return to Queued active, clear its test count, and show the line "Restarted (attempt {attempt})".
9. WHILE a step is active, THE Pipeline SHALL pulse only that step's indicator, and SHALL show a static indicator under Reduced_Motion.
10. WHEN the run finishes and the Run_View has `started_at` and `finished_at`, THE Pipeline SHALL show the run duration computed from those two values in JetBrains Mono; otherwise THE Pipeline SHALL show no duration.
11. THE Pipeline SHALL show a step as complete only after the Run_Event that ends that step was applied.

### Requirement 15: Test results tab

**User Story:** As a learner, I want per-test results that appear as each test finishes, so that I am not staring at a spinner.

#### Acceptance Criteria

1. WHILE no run has started on this page, THE Test results tab SHALL show the empty state "No run yet. Run samples or submit to see results here."
2. WHEN a `test` Run_Event arrives, THE Test results tab SHALL show or update the row with that ordinal, with its verdict in words, a verdict icon, and `time_ms` in JetBrains Mono.
3. WHILE a Run is in progress, THE Test results tab SHALL show one row per sample of `ProblemDetail.samples` in ordinal order, label the rows without a `test` event as Queued, and label the lowest-ordinal unreported row as Running while the Stream_State status is `compiling` or `running`.
4. WHILE a Submit is in progress, THE Test results tab SHALL show only rows that a `test` Run_Event reported.
5. THE Test results tab SHALL show a sample row's input, expected and actual output as plain text, truncated to `OUTPUT_DISPLAY_CHARS` with a visible truncation note.
6. THE Test results tab SHALL show hidden-test rows with ordinal, verdict and time only.
7. WHILE a test row is Running, THE Test results tab SHALL show a Skeleton bar in the output cell, with no shimmer under Reduced_Motion.
8. WHEN the run finishes, THE Test results tab SHALL show the rows from the Run_View, a summary line with `passed` of `total`, and the run outcome in words.
9. WHEN a new run starts, THE Test results tab SHALL keep the previous finished rows, marked "Previous run", until the new run's first `test` Run_Event or terminal event arrives.

### Requirement 16: Verdict and outcome states

**User Story:** As a learner, I want each kind of failure explained, so that I know what went wrong.

#### Acceptance Criteria

1. WHEN a run finishes with verdict `accepted`, THE Editor_Column SHALL show "Accepted" with a pass icon and `passed` of `total`.
2. WHEN a run finishes with verdict `wrong_answer`, THE Test results tab SHALL keep the expected and actual values of each failed sample row visible without an extra click.
3. WHEN a run finishes with verdict `runtime_error`, THE Test results tab SHALL show "Runtime error" and, for failed sample rows, the `stderr` text as plain text; for hidden rows THE Test results tab SHALL state that hidden tests show no output.
4. WHEN a run finishes with verdict `compile_error`, THE Editor_Column SHALL select the Console tab and show `done.compile_output` as plain text with the heading "Compile error".
5. WHEN a run finishes with verdict `time_limit`, THE Editor_Column SHALL show "Time limit exceeded" with the failing test ordinals and a "Run again" button that resends the same request with the current editor source.
6. WHEN a run finishes with verdict `memory_limit` or `output_limit`, THE Editor_Column SHALL show the verdict in words with the failing test ordinals.
7. WHEN an `error` Run_Event with code `retries_exhausted` arrives, THE Editor_Column SHALL show "Internal error (not a wrong answer)" and a "Run again" button, and SHALL NOT show the run as a wrong answer.
8. WHEN an `error` Run_Event with code `expired` or any other code arrives, THE Editor_Column SHALL show the event's `message` as plain text and a "Run again" button.

### Requirement 17: Network failure and retry

**User Story:** As a learner on a flaky connection, I want a failed request to be retryable without losing my code, so that a dropped connection costs me nothing.

#### Acceptance Criteria

1. IF `POST /api/runs` fails for a network or server reason, THEN THE Editor_Column SHALL show the safe message from `ApiRequestError` (or the fixed fallback line) and a "Try again" button that resends the request with the current editor source.
2. IF `POST /api/runs` returns 429, THEN THE Editor_Column SHALL show the wait time from `retryAfterSeconds` and SHALL enable "Try again" only after that wait.
3. IF `POST /api/runs` returns 401, THEN THE Editor_Column SHALL show a sign-in link that returns to this page.
4. IF the event stream fails or closes without a terminal event and the following `GET /api/runs/{id}` also fails, THEN THE Editor_Column SHALL show "The result could not be loaded." with a "Reload result" button that repeats `GET /api/runs/{id}` for the same run id, without starting a new run.
5. WHILE the browser reconnects the event stream, THE Pipeline SHALL keep its last real state and SHALL show the line "Reconnecting to live results…".
6. WHEN any request fails, THE Draft_Store and the editor SHALL keep the learner's source unchanged.

### Requirement 18: Console tab

**User Story:** As a learner, I want compiler and program output in one place, so that I can debug errors.

#### Acceptance Criteria

1. THE Console tab SHALL show the entries from `buildConsoleEntries` (compile output and sample stderr) as plain text in JetBrains Mono.
2. WHEN a finished run has console entries, THE Editor_Column SHALL mark the Console tab with a count badge in text.
3. WHEN a run has no console entries, THE Console tab SHALL show the empty state "No console output for this run".
4. THE Console tab SHALL truncate output to the display cap and state that it was truncated.

### Requirement 19: Efficiency tab

**User Story:** As a learner, I want to see the measured timings behind the Familiar's mood, so that I can trust its judgement.

#### Acceptance Criteria

1. WHEN a `bench_start` Run_Event arrives, THE Efficiency tab SHALL list the announced sizes as pending points.
2. WHEN a `bench_point` Run_Event arrives, THE Efficiency tab SHALL show the point's `n` and `median_ns` (as a readable duration) in a table and a small chart, with the table as the text alternative.
3. WHEN a `complexity` Run_Event arrives, THE Efficiency tab SHALL show "Looks O({class})", the confidence in words, "Reference O({reference})", and the ratio to the same-language baseline when `ratio_vs_baseline` is not null.
4. THE Efficiency tab SHALL word results as observations and SHALL label the top result "Matches reference complexity", never "optimal".
5. WHEN a run is accepted and no `bench_start` Run_Event arrived, THE Efficiency tab SHALL show "Correctness only. This problem has no timing check."
6. WHILE no run has finished, THE Efficiency tab SHALL show the empty state "Submit a passing solution to measure how it scales."
7. WHEN a run is not accepted, THE Efficiency tab SHALL show "Timing runs only after every test passes."

### Requirement 20: Ghost hunt tab and Ghost Engine card

**User Story:** As a learner whose submission failed, I want to see the ghost search and the counterexample it found, so that I understand the bug.

#### Acceptance Criteria

1. WHILE no Submit has failed on this page, THE Ghost_Engine_Card SHALL show the sleeping state "Sleeping. If a submit fails, it rises with the input that broke you." with the `wraith-pale` art still.
2. WHEN a `ghost_hunting` Run_Event arrives, THE Ghost_Engine_Card SHALL show "Searching for an input that breaks your code…" with the spec-1 `Wraith` float gated by the motion controller, and THE Ghost hunt tab SHALL show the same status.
3. WHEN `shrink_step` Run_Events arrive, THE Ghost hunt tab SHALL replay only the recorded steps through the existing `GhostPanel` and `planPlayback`, as a static list under Reduced_Motion.
4. WHEN a `ghost` Run_Event arrives, THE Ghost_Engine_Card SHALL show "Counterexample found" with the minimized input as plain text and a control that selects the Ghost hunt tab, and THE Ghost hunt tab SHALL show the ghost input, expected and actual values and the Bug Autopsy through the existing `AutopsyCard`.
5. THE Ghost_Engine_Card and THE Ghost hunt tab SHALL describe the result as the smallest failing input found within the budget, and SHALL NOT call it the smallest possible input.
6. WHEN a failed Submit finishes after a `ghost_hunting` Run_Event without a `ghost` Run_Event, THE Ghost_Engine_Card SHALL say that no counterexample was found within the time budget.
7. WHEN the ghost is shown, THE Ghost hunt tab SHALL offer "Run with this input" using the existing ghost run (`POST /api/runs/ghost`) with the stored ghost input and source run id.
8. IF the `ghost` payload fails contract parsing, THEN THE Ghost hunt tab SHALL show the malformed-ghost error state and SHALL show no ghost values.
9. THE Ghost_Engine_Card SHALL play at most one reveal reaction per ghost, and none under Reduced_Motion.

### Requirement 21: Familiar rail scene

**User Story:** As a learner, I want the moonlit scene around the Familiar, so that the workspace carries the Counterspell costume.

#### Acceptance Criteria

1. THE Rail_Scene SHALL use spec-1 `SceneStage` in the `rail` extension variant, cropped so that the moon, graves and fog are visible behind the Familiar.
2. THE Rail_Scene SHALL fade into the opaque rail surface with a mask before the Familiar panel text starts.
3. THE Rail_Scene SHALL load layers lazily with reserved boxes and the placeholder colour `#0d1214`, as spec-1 `SceneStage` defines.
4. IF a Rail_Scene image fails to load, THEN THE Rail_Scene SHALL keep the placeholder colour and the other layers, and the Familiar and its controls SHALL stay usable.
5. THE Rail_Scene SHALL render the Familiar art as an overlay on the scene, not as a scene layer.

### Requirement 22: Familiar character, mood and reaction

**User Story:** As a learner, I want the Familiar to react once to each real result, so that its personality never misleads me.

#### Acceptance Criteria

1. WHILE no Measured_Mood exists for the current run, THE Familiar SHALL show the neutral `jack-o-lantern-orange` still.
2. WHEN a `familiar` Run_Event arrives, THE Familiar SHALL show the approved mood still `familiar-{mood}-{name}.webp` for that Measured_Mood, crossfading from the previous still.
3. THE Familiar SHALL change its still only on a `familiar` Run_Event or a `restarted` Run_Event (which returns it to the neutral still), and SHALL NOT change it on a timer, on typing, or from speech text.
4. THE Familiar SHALL idle with a vertical bob of at most 4 px over a cycle of about 5 s, gated by the spec-1 motion controller.
5. WHEN a run's terminal event arrives live on this page, THE Familiar SHALL play exactly one Familiar_Reaction of 800–1200 ms chosen from the Measured_Mood and verdict (the existing crack-and-burst for a failure with mood 1, the laugh burst for mood 5, a single glow pulse otherwise).
6. THE Familiar SHALL decide the reaction with the spec-1 marker store extended for live results: a reaction plays when the result arrived live on this page and its run id differs from the Reaction_Marker, and the Reaction_Marker is written when the reaction starts.
7. WHEN the page reloads or the stream replays an earlier run, THE Familiar SHALL show the matching still without a Familiar_Reaction.
8. WHILE Reduced_Motion is active or the Familiar is muted, THE Familiar SHALL show the static still and a text badge, with no idle bob and no Familiar_Reaction.
9. THE Familiar SHALL expose an `aria-live="polite"` text equivalent with the mood name and the measured class and reference when known, updated only on a new Measured_Mood or terminal event.
10. THE Familiar SHALL use no video element and no `.webm` file; THE workspace SHALL NOT use `AnimatedJacko.svelte` or `AnimatedArt.svelte` video sources.

### Requirement 23: Speech bubble and Familiar controls

**User Story:** As a learner, I want the Familiar to explain my result in plain words, and to quiet it when I want, so that it helps without distracting me.

#### Acceptance Criteria

1. WHEN a run finishes, the learner is signed in and the speech preference is not `off`, THE Familiar_Rail SHALL request the Speech_API at most once for that run through the existing speech guard.
2. WHEN the Speech_API returns, THE speech bubble SHALL show the `body` as plain text with its label ("AI hint" or "Measured summary") visible in the bubble.
3. IF the Speech_API fails, THEN THE speech bubble SHALL show the fixed unavailable line from `web/src/lib/api/familiar.ts`.
4. WHILE no run has finished on this page, THE speech bubble SHALL show the fixed invitation "Run your code and I'll judge how it scales." and no AI label.
5. WHILE a speech request is in flight, THE speech bubble SHALL show a Skeleton line.
6. THE speech bubble SHALL stay inside the Rail_Scene box and SHALL NOT overlap the Mute and Hide controls or the Familiar panel text.
7. THE Familiar panel SHALL show Mute and Hide buttons with accessible names and pressed states; WHEN the learner toggles one, THE Workspace_Page SHALL save only the changed field through the Prefs_API when signed in, and keep the choice locally when signed out or when the save fails.
8. WHILE the Familiar is hidden, THE Familiar_Rail SHALL show a small Familiar indicator button that unhides it, and SHALL keep the text equivalent, the Complexity_Meter and the Ghost_Engine_Card visible.
9. THE Familiar panel SHALL keep the existing "How does it judge me?" disclosure with the measurement limits.

### Requirement 24: Complexity meter

**User Story:** As a learner, I want a simple scale that shows how my measured scaling compares with the reference, so that I learn to care about complexity.

#### Acceptance Criteria

1. THE Complexity_Meter SHALL place classes in the order `1`, `log n`, `n`, `n log n`, `n^2`, `n^3`, `2^n` from `crates/common/src/familiar/class.rs`, labelled in O-notation at both ends.
2. WHEN a `complexity` Run_Event arrives, THE Complexity_Meter SHALL mark the measured class and the reference class on the scale, each with a text label and a distinct marker shape.
3. WHILE no `complexity` Run_Event exists for the current run, THE Complexity_Meter SHALL show an empty track with the text "Not measured yet".
4. WHERE the confidence is low, THE Complexity_Meter SHALL show the measured marker as hollow with the text "low confidence".
5. WHERE the client complexity guess (`web/src/lib/familiar/guess/`) is enabled, THE Familiar panel SHALL show the guess as a line labelled "Guess from reading your code", and THE guess SHALL NOT move the Complexity_Meter markers or change the mood.
6. THE Familiar panel SHALL show no space-complexity value.

### Requirement 25: Motion budget and reduced motion

**User Story:** As a motion-sensitive learner, I want the workspace calm and all looping motion to stop when I ask, so that I can focus on code.

#### Acceptance Criteria

1. THE Workspace_Page SHALL run at most one animated `SceneStage` (the Rail_Scene) plus at most three other Decorative_Loop groups at the same time: the Familiar idle bob, the Ghost Engine wraith float (only while searching) and the Art_Band fog drift.
2. THE Art_Band SHALL render its `SceneStage` with the spec-1 still composition, except for the one fog drift loop.
3. THE Workspace_Page SHALL gate every Decorative_Loop with spec-1 `createMotion`, pausing loops while the document is hidden or the element is off-screen.
4. WHILE Reduced_Motion is active, THE Workspace_Page SHALL run no Decorative_Loop, no Familiar_Reaction and no pipeline pulse, and SHALL keep all art, mood stills and status text as static visuals.
5. THE Workspace_Page SHALL animate only `transform` and `opacity` (plus the moon `filter: brightness` defined in `ANIMATION-NOTES.md`), with `will-change: transform` only on animated layers.
6. THE Workspace_Page SHALL use GSAP only inside the existing Familiar mascot code, and SHALL implement scene and pipeline motion with CSS and SVG.
7. THE Workspace_Page SHALL keep the existing `workspace-ember` hairline static.

### Requirement 26: Assets and loading

**User Story:** As a learner on a slow connection, I want the art to load without blocking or shifting the page, so that I can start reading at once.

#### Acceptance Criteria

1. THE Workspace_Page SHALL use only approved art from `web/static/art/` and clean inline SVG shapes, with no generated replacement art.
2. THE Workspace_Page SHALL contain no `<video>` element and SHALL reference no `.webm` or `.mp4` file.
3. THE Workspace_Page SHALL load every decorative image with `loading="lazy"` and `decoding="async"`, with `alt=""` and `aria-hidden="true"`.
4. THE Workspace_Page SHALL reserve every image box with `width` and `height` attributes or a CSS `aspect-ratio`, so that image loading causes no layout shift.
5. THE Workspace_Page SHALL load the Familiar_Rail art and the mascot code after the editor is usable or the Editor_Skeleton has shown for the existing atmosphere fallback time, so that art never delays the statement or the editor.

### Requirement 27: Keyboard and screen readers

**User Story:** As a keyboard or screen-reader user, I want every tab, control and result reachable and announced, so that I can practise without a mouse.

#### Acceptance Criteria

1. THE Problem_Pane tabs and THE Results_Tabs SHALL each follow the WAI-ARIA tabs pattern: `role="tablist"`, `role="tab"` with `aria-selected` and `aria-controls`, Left and Right arrows to move between tabs, Home and End to the first and last tab, and one tab stop per tab list.
2. THE Workspace_Page SHALL make every link, button, tab, test row and Familiar control reachable with Tab in an order that follows the visual reading order: Toolbar, Problem_Pane, editor, Pipeline, Results_Tabs, Familiar_Rail.
3. THE Workspace_Page SHALL announce, through one polite live region, the start of a run, each Pipeline step change, the final outcome, a found counterexample and a network failure, and SHALL NOT announce animation frames or individual test rows.
4. THE Workspace_Page SHALL announce errors that block an action (request failures, editor load failure) through `role="alert"`.
5. THE Workspace_Page SHALL give every icon that carries meaning (verdict, pipeline step, difficulty) an accessible name, and SHALL hide decorative art from assistive technology.
6. WHEN focus is inside Monaco, THE Workspace_Page SHALL keep Tab available to leave the editor through Monaco's tab-trap toggle (Ctrl+M) and SHALL state that key in the editor's accessible description.

### Requirement 28: Additive submissions filter (conditional)

**User Story:** As a learner, I want the Submissions tab to load only this spell's history, so that the tab is fast and correct.

#### Acceptance Criteria

1. WHERE Brighton approves the extension, THE Submissions_API SHALL accept an optional `problem` query parameter holding a catalogue slug, and SHALL return only the authenticated owner's submissions for that slug, newest first, with the existing cursor paging.
2. IF the `problem` value is not a valid slug, THEN THE Submissions_API SHALL return 400 `invalid_request` with a plain message.
3. THE Submissions_API SHALL keep every existing parameter, field and behaviour, so that a request without `problem` returns the same response as today.
4. THE Submissions_API SHALL constrain the query by the authenticated user before filtering by slug, and SHALL expose no other learner's data.
5. THE extension SHALL ship with Rust unit tests and `pg_` database tests for ownership, slug filtering, paging and invalid input, and with web client tests.

### Requirement 29: Deferred and out-of-scope items

**User Story:** As Brighton, I want the boundaries of this spec written down, so that nothing extra is built before the v1 deadline.

#### Acceptance Criteria

1. THE spec SHALL treat these items as deferred until after 5 Dec 2026: draggable column dividers and persisted panel sizes; the full mobile tabbed workspace (Spell, Code, Results, Hints tabs); persisted filters; and the atmospheric-animations on/off setting.
2. THE spec SHALL treat these items as out of scope: the dashboard and Grimoire pages (spec 1); the app's top navigation bar; changes to judging, the run lifecycle, the event contract, hint generation, the Familiar mood rules, authentication, the palette values and the fonts; AI hint requests from the Hints tab (`web/src/lib/hints/client.ts`); space-complexity measurement; collapsible left and right columns; and any video file.
3. THE spec SHALL leave the history specs listed in the introduction unchanged.
4. THE spec SHALL make no server change other than Requirement 28, and only after Brighton approves it.

### Requirement 30: Verification

**User Story:** As Brighton, I want evidence that the workspace works and matches the approved look, so that I can approve the merge.

#### Acceptance Criteria

1. THE implementation SHALL follow strict TDD per `.kiro/steering/tdd-and-quality.md`, with vitest unit and component tests for the pipeline model, test-row model, tab keyboard model, constraint and example de-duplication, the live-reaction decision, the meter model, and every loading, empty and error state named in this document.
2. THE implementation SHALL include tests that feed recorded Run_Event sequences (Fixtures) for accepted, wrong answer, runtime error, compile error, time limit, internal error, restarted, ghost found and ghost not found, and assert the Pipeline, rows, Familiar and Ghost_Engine_Card states.
3. THE implementation SHALL include tests that assert no Decorative_Loop and no Familiar_Reaction under Reduced_Motion, loop pausing when hidden or off-screen, and no `<video>`, `.webm` or `.mp4` in workspace output.
4. THE implementation SHALL extend the spec-1 source guard (T67) and CSS motion guard (T68) to the workspace files.
5. THE implementation SHALL pass `cd web && npm run check && npm run build && npm run test`, plus the Playwright workspace test in `web/e2e/`, and, for any Rust change, `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets --all-features --locked -- -D warnings` and `cargo test --workspace --all-features --locked`.
6. THE final task SHALL capture the workspace at 1440×900, 1024 px wide and 390 px wide plus a Reduced_Motion capture, compare them with `refs/workspace-v3.png`, list every intentional difference (real data, no space line, Geist titles), and write the result to `.kiro/specs/workspace-v3/final-evidence.md`.
7. THE implementation SHALL be split into tasks sized for claude-haiku-5.5, each naming its files and check commands, ordered so that the app builds and the workspace works after each task, with the final visual check assigned to the Opus model.
8. THE implementation SHALL commit, push, merge or deploy only after Brighton's explicit yes, never with `git add -A`.

## Open questions for Brighton

Each question has a default. Until Brighton answers, the design and tasks use the default.

1. **Spec-1 timing.** Spec 1 is not merged, and the v1 deadline is 5 Dec. *Default:* wait for the spec-1 shared-module tasks (T01, T15–T27) to merge (Requirement 1). Only the workspace view models that import nothing from spec 1 (pipeline, rows, tabs, de-duplication) start before that.
2. **"Running tests (n of m)" on Submit.** No Run_Event carries the hidden test total before `done.total`. Adding it would change the judge and the public event contract. *Default:* no contract change. Runs show "n of m" with m = sample count; Submits show "Running tests (n done)" until `done`.
3. **Elapsed time.** The mockup's "1.4 s" could be a ticking client clock, but that is not a server value. *Default:* no live clock. After the run finishes, show the duration from the Run_View's `started_at` and `finished_at`, plus per-test `time_ms` on rows.
4. **Queued and Running placeholder rows.** These rows are derived from the problem's sample list and from the judge running tests in order (system design §5). *Default:* show them for Run only, as Requirement 15.3 says. Submits show reported rows only. If you want no inferred rows at all, the Running label is dropped and the unreported samples show as Queued.
5. **Submissions tab data.** `GET /api/submissions` has no `problem` filter. *Default:* approve the additive `?problem={slug}` filter (Requirement 28). If you decline, the tab shows a link to `/dashboard/submissions` instead (Requirement 11.9).
6. **Art band pumpkin.** The mockup's carved "{ }" face is not an approved asset, and new art may not be generated. *Default:* use the approved `jack-o-lantern-orange` still over the `foot` scene crop. Composed banner `09-composed-banner-*.webp` is the alternative if you prefer it.
7. **Statement duplicates.** The statement markdown in 205 of 209 packs repeats Constraints (and Examples) that the API also sends as `constraints` and `samples`. *Default:* render the structured fields and drop the statement's own Constraints and Examples sections when the structured field is non-empty (Requirement 8.5). Explanatory text in the statement's Examples list (for example "— 9 finds no slot") is then not shown. The alternative keeps the statement's Examples list and drops the structured sample rows.
8. **First-run reaction.** Spec-1 `decideReaction` stores the first id without reacting. That rule would swallow the first live result in the workspace. *Default:* extend `seen-result.ts` with a live-result decision (Requirement 22.6) instead of writing a second module.
9. **Guess line.** The client guess in `familiar/guess/` is stretch FAM-2 code that is already mounted. *Default:* keep it as a labelled "Guess from reading your code" line under the meter. It never moves the meter or the mood. The mockup's "O(1) space" is dropped because nothing measures space.
10. **Run/Submit while Monaco has failed.** *Default:* disabled until the editor is ready (Requirement 12.8). Otherwise the learner would submit source they cannot see. The draft is kept for the retry.
11. **Rail on tablet.** The brief says the rail "collapses under the editor" for 768–1023 px. *Default:* the full rail content moves below the Editor_Column, with the scene height reduced. It is not hidden behind a toggle.
12. **Loop budget.** Two scene uses (the rail and the art band) would exceed spec 1's "one scene plus three loop groups" cap. *Default:* only the rail scene animates. The art band uses the still composition plus one fog drift (Requirement 25.1–25.2).
13. **Hint rung count.** The problem detail does not say how many authored rungs exist. The shell uses the constant 4 (R1–R4). *Default:* keep 4 as the ladder length and treat the server's `next_rung: null` as "no more hints".
