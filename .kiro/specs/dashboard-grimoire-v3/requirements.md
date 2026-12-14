# Requirements Document

## Introduction

This spec rebuilds the signed-in **Dashboard** (`/dashboard`) and the **Grimoire** problems page (`/problems`) to the approved v3 look. The Halloween costume is visible again: painted art gets its own stage, and text sits on solid surfaces. The rebuild applies the refinements Brighton adopted from the 1 Dec 2026 design review, and every number, label and status on both pages comes from real backend data.

The authoritative source is `docs/design-refs/dashboard-grimoire-v3/BRIEF.md`. Where the brief conflicts with a reference, the brief wins. Other sources:

- `web/static/art/scene/ANIMATION-NOTES.md`: scene layer z-order, positions, keyframes and reduced-motion rules.
- `docs/design-refs/dashboard-grimoire-v3/refs/refinement-review-2026-12-01.md`: the numbers for type, motion, hero sizing, heatmap, rows, states and breakpoints, where the brief adopts an item.
- `docs/design-refs/dashboard-grimoire-v3/refs/v3-design-notes-2026-12-01.md`: v3 rationale. Its Creepster page titles and its timer-driven Familiar reactions are superseded.
- Reference images `refs/dashboard-approved-2026-12-01.jpg`, `refs/dashboard-v3.png` and `refs/grimoire-v3.png`. Their Creepster page titles are overridden by Geist. Their numbers, problem names, tags, "NEW" badge, streaks and submissions are illustrative only.
- `.kiro/specs/dashboard-redesign/` (history; not edited). This spec supersedes its visual layout and keeps its data contracts: UTC activity days, distinct-problem heatmap intensity, the additive `GET /api/dashboard` fields, and `GET /api/submissions` history.
- `docs/palette.md`, `web/src/app.css`, `.kiro/steering/frontend.md`, `.kiro/steering/dashboard-grimoire-v3.md`, the Impeccable skill, and Brighton's standing decisions (official art, approved Familiar mood stills, no faked moods).

### Scope

In scope: the `/dashboard` and `/problems` routes, the components they render, the skull favicon and web manifest, the scene assets in `web/static/art/scene/`, and additive, backward-compatible extensions to `GET /api/dashboard` and `GET /api/problems` with tests.

Out of scope (deferred until after 5 Dec 2026, see Requirement 22): draggable dividers, the mobile tabbed workspace, persisted filters, and an animations on/off setting. The workspace page (`/problems/[slug]`) is out of scope. Video files (`.webm`, `.mp4`) are out of scope for both pages. Changes to judging, run lifecycle, FSRS scheduling, authentication, the palette values, or the fonts are out of scope.

### Data map (what each element reads)

This map is the result of reading the real handlers and parsers on 2 Dec 2026: `crates/server/src/dashboard/{types.rs,query.rs}`, `crates/server/src/catalogue/{dto.rs,read.rs,handlers.rs}`, `crates/server/src/submissions/{types.rs,handler.rs}`, `web/src/lib/dashboard/types.ts`, `web/src/lib/submissions/types.ts` and `web/src/routes/problems/+page.svelte`. "Existing" means the field is in the response today. "Extension" means an additive, backward-compatible field is needed (Requirement 19). "Derived" means the client computes it from existing fields with no new request.

| Page | UI element | Source endpoint and field | Status |
|---|---|---|---|
| Dashboard | Hero featured problem title, difficulty chip, concept chip | `GET /api/dashboard` → `review_summary.next_review.challenge` when present, else `suggested_challenges[0]` (`title`, `difficulty`, `concepts[]`), via existing `selectPrimaryAction` | Existing |
| Dashboard | Hero reason sentence | `suggested_challenges[0].reason` (`practice_weak_concept` / `continue_track`) plus `weak_concepts[]` (`name`, `failure_count`); review case from `review_summary` | Existing (templated from codes and counts only) |
| Dashboard | Hero "Start practice" link | slug of the featured problem → `/problems/{slug}` | Existing |
| Dashboard | Hero "Random unsolved" | `GET /api/problems` → `problems[].status` (`unattempted` / `attempted`), fetched on activation | Existing (separate request on click) |
| Dashboard | Hero reviews line | `review_summary.due_count` (due now) | Existing. "Due tomorrow" is not available and is not shown |
| Dashboard | Familiar speech bubble verdict | `recent_judged_submissions[0]` (`id`, `verdict`, `status`, `problem.title`, `finished_at`) | Existing |
| Dashboard | Familiar mood still | `recent_judged_submissions[0].familiar_mood` (1–5, nullable; persisted measured mood) | Extension |
| Dashboard | Stats strip: spells solved | `solved.total` | Existing |
| Dashboard | Stats strip: published total ("/ N") | `solved.published_total` | Extension |
| Dashboard | Stats strip: day streak | `streak.current_days`, `streak.active_today` | Existing |
| Dashboard | Stats strip: active days, 12 months | count of `activity_stats[]` entries inside the trailing 12 UTC months (the list is bounded at 366 days) | Derived |
| Dashboard | Stats strip: reviews due | `review_summary.due_count`, or 0 when `review_summary` is null | Existing |
| Dashboard | Stats strip: difficulty breakdown | `solved.by_difficulty.{easy,medium,hard}` | Existing |
| Dashboard | Candle ledger cells and intensity | `activity_stats[].date`, `.distinct_problems` | Existing |
| Dashboard | Candle ledger tooltip: accepted solutions | `activity_stats[].accepted_submits` | Existing |
| Dashboard | Candle ledger tooltip: attempts | `activity_stats[].attempts` (all completed Runs and Submits that day) | Extension (today only `completed_submits`, Submit mode only, exists) |
| Dashboard | Concepts to revisit chips | `weak_concepts[]` (`slug`, `name`, `failure_count`) | Existing |
| Dashboard | Recent submissions rows | `recent_judged_submissions[]` (`id`, `problem_slug`, `problem`, `lang`, `verdict`, `status`, `passed`, `total`, `finished_at`) | Existing |
| Dashboard | Recent submissions "ghost counterexample" marker | `recent_judged_submissions[].ghost_found` (true when the run stored a public `ghost` run event) | Extension |
| Dashboard | Active run row ("in progress") | `active_submissions[]` (`status`, `problem_slug`, `problem`) | Existing |
| Dashboard | Extra challenges rows | `suggested_challenges[1..]` (`slug`, `title`, `difficulty`, `concepts`) not equal to the featured problem | Existing |
| Dashboard | Full history link | `/dashboard/submissions` page using `GET /api/submissions` | Existing |
| Grimoire | Rows: title, difficulty, topics | `GET /api/problems` → `problems[].title`, `.difficulty`, `.concepts[]` | Existing |
| Grimoire | Row status icon | `problems[].status` (`solved` / `attempted` / `unattempted`, `null` when anonymous) | Existing |
| Grimoire | Row one-line description | none; no summary field exists in `ProblemSummary` or in the `problems` table | Not available. Omitted unless Brighton approves an extension (Open question 3) |
| Grimoire | "NEW" badge | none | Not available. Omitted |
| Grimoire | Schools sidebar with solved/total counts, group headers and mini progress | `problems[].track.{slug,name}` and `.status` | Derived |
| Grimoire | Topics sidebar with counts | `problems[].concepts[]` | Derived |
| Grimoire | Header "N of M spells mastered" | N from `status = 'solved'` count; M from `total_published` | M: Extension (the list is capped at `LIST_CAP = 200` rows in `catalogue/read.rs`, so `problems.length` can undercount) |
| Grimoire | Streak nudge in sidebar | `GET /api/dashboard` → `streak.current_days` (signed-in only) | Existing (one extra request when signed in) |
| Grimoire | "Continue" button | `GET /api/dashboard` → newest entry of `recent_submissions[]` whose problem has `status = 'attempted'` in the catalogue | Derived (Open question 5) |
| Grimoire | Concept filter from dashboard chip | URL query `?concept={slug}` read once on load | Existing route, new client behaviour |

## Glossary

- **Dashboard_Page**: the SvelteKit route `/dashboard` and the components it renders for a signed-in learner.
- **Grimoire_Page**: the SvelteKit route `/problems`, the catalogue of published problems ("spells") grouped by track ("school").
- **Dashboard_API**: `GET /api/dashboard`, the authenticated, ownership-scoped, single-query dashboard read in `crates/server/src/dashboard/`.
- **Catalogue_API**: `GET /api/problems`, the public catalogue list in `crates/server/src/catalogue/`, with per-caller `status` when signed in.
- **Submissions_API**: `GET /api/submissions`, the authenticated, cursor-paginated submission history in `crates/server/src/submissions/`.
- **Hero**: the top section of the Dashboard_Page with a text zone (featured problem and actions) and an art zone (Scene_Stage, wraith and Familiar).
- **Header_Band**: the top section of the Grimoire_Page with the title, progress line and an art zone.
- **Scene_Stage**: a container that holds the layered scene art from `web/static/art/scene/`, positioned and animated per `ANIMATION-NOTES.md`.
- **Decorative_Loop**: any continuously repeating CSS or SVG animation that conveys no information (fog, trees, smoke, bats, moon glow, floating wraith, lantern sway, candle glow, Familiar idle bob).
- **Familiar**: the jack-o'-lantern mascot rendered from the approved still images in `web/static/art/familiar/` (mood stills `moods/familiar-{1-furious,…,5-laughing}` and the orange body), using the existing component code under `web/src/lib/familiar/`.
- **Familiar_Reaction**: a single, non-repeating 800–1200 ms animation of the Familiar.
- **Latest_Result**: the first entry of `recent_judged_submissions` in the Dashboard_API response, which is the newest completed Submit-mode row of the learner.
- **Seen_Result_Marker**: the id of the last Latest_Result for which a Familiar_Reaction played, stored in the browser's local storage per signed-in user.
- **Candle_Ledger**: the GitHub-style contribution heatmap on the Dashboard_Page, with Monday-to-Sunday rows and week columns.
- **Activity_Day**: a UTC calendar date with at least one completed Run or Submit by the learner (existing meaning from `dashboard-redesign`).
- **Status_Icon**: the themed Grimoire_Page row icon for one problem status, drawn as a candle: unlit (unattempted), smouldering (attempted), lit (solved).
- **Filter_State**: the Grimoire_Page search text, difficulty choice, status choice, selected school and selected topics.
- **Filter_Chip**: a visible, removable chip that names one active part of the Filter_State.
- **Skeleton**: a non-animated or reduced-motion-safe placeholder whose boxes match the final layout of the content that is loading.
- **Reduced_Motion**: the browser state where `prefers-reduced-motion: reduce` matches.
- **Type_Scale**: page title 32/40 px, featured problem 28/36 px, section heading 18/26 px, body 15/24 px, supporting 13/20 px, code 14/22 px (size/line height).
- **Steel_Night_Tokens**: the semantic CSS variables in `web/src/app.css` defined by `docs/palette.md`.
- **Viewport_Classes**: wide (≥ 1280 px), standard (1024–1279 px), tablet (768–1023 px), mobile (< 768 px) CSS viewport widths.

## Requirements

### Requirement 1: Real data only

**User Story:** As a learner, I want every number, label and status on the Dashboard and Grimoire to be true, so that I can trust what the pages tell me about my practice.

#### Acceptance Criteria

1. THE Dashboard_Page SHALL render counts, streaks, dates, verdicts, test counts, moods, tags and progress only from fields of the Dashboard_API, Catalogue_API or Submissions_API listed in the data map, or from values derived from those fields.
2. THE Grimoire_Page SHALL render titles, difficulties, topics, statuses, counts and progress only from fields of the Catalogue_API and Dashboard_API listed in the data map, or from values derived from those fields.
3. IF a field an element needs is absent from the response, THEN THE Dashboard_Page and THE Grimoire_Page SHALL omit that element or show the element's empty state.
4. THE Dashboard_Page and THE Grimoire_Page SHALL build all recommendation and reason sentences from templates filled only with response values (reason codes, concept names, counts, titles).
5. THE production build SHALL contain no mockup sample values (for example "18 / 200", "6 days", "41", "The Calm Gaps" as a fixed string) in either page's components; test fixtures SHALL be labelled as fixtures and SHALL live only in test files.
6. IF a response fails contract parsing, THEN THE Dashboard_Page and THE Grimoire_Page SHALL show the error state of Requirement 14 (Dashboard_Page) or Requirement 18 (Grimoire_Page) and SHALL NOT render partial guessed values.

### Requirement 2: Typography

**User Story:** As a learner, I want a clear, consistent type hierarchy, so that I can scan each page quickly and the wordmark stays distinctive.

#### Acceptance Criteria

1. THE Dashboard_Page and THE Grimoire_Page SHALL use the `--font-wordmark` (Creepster) family only for the COUNTERSPELL wordmark.
2. THE Dashboard_Page SHALL render the page title ("Tonight's ritual") in Geist weight 600 at 32/40 px and the featured problem title in Geist weight 600 at 28/36 px.
3. THE Grimoire_Page SHALL render the page title ("Grimoire") in Geist weight 600 at 32/40 px.
4. THE Dashboard_Page and THE Grimoire_Page SHALL render section headings at 18/26 px weight 600, body text at 15/24 px, and supporting text at 13/20 px, in Geist.
5. THE Dashboard_Page and THE Grimoire_Page SHALL render statistics, counts, test counts, dates in rows, and code in JetBrains Mono, with code at 14/22 px.
6. THE Dashboard_Page and THE Grimoire_Page SHALL use uppercase text only for the wordmark and small section labels.

### Requirement 3: Palette and contrast

**User Story:** As a learner with low vision, I want readable text and clear controls on both pages, so that the themed art never costs me legibility.

#### Acceptance Criteria

1. THE Dashboard_Page and THE Grimoire_Page SHALL use only Steel_Night_Tokens for colour and SHALL add no raw hex colours to components, except the scene placeholder colour `#0d1214` and the moon glow colour `rgb(190 208 245)` named in `ANIMATION-NOTES.md`.
2. THE Dashboard_Page and THE Grimoire_Page SHALL meet a contrast ratio of at least 4.5:1 for normal text, at least 3:1 for large text (≥ 24 px, or ≥ 18.66 px bold), and at least 3:1 for essential control boundaries and status indicators, measured against the opaque surface behind them.
3. THE Dashboard_Page and THE Grimoire_Page SHALL place every block of body text, row, tooltip and control on an opaque Steel_Night surface, with no painted art and no reduced-opacity layer behind the text.
4. THE Dashboard_Page and THE Grimoire_Page SHALL render secondary text with `--text-muted` or `--text-subtle` at full opacity.
5. THE Dashboard_Page and THE Grimoire_Page SHALL render primary buttons with an `--accent-candle` background and dark `--bg` text.
6. THE Dashboard_Page and THE Grimoire_Page SHALL use `--success` colours only for pass, accepted and solved states, and `--danger` colours only for failures and errors.
7. THE Dashboard_Page and THE Grimoire_Page SHALL convey difficulty, verdict, problem status, filter selection and heatmap intensity with text, an icon shape or an accessible name in addition to colour.

### Requirement 4: Focus and keyboard access

**User Story:** As a keyboard user, I want to reach and operate every control on both pages, so that I can practise without a mouse.

#### Acceptance Criteria

1. THE Dashboard_Page and THE Grimoire_Page SHALL show a visible 2 px `--focus` (candle) outline with a 3 px offset on every focused interactive element.
2. THE Dashboard_Page and THE Grimoire_Page SHALL make every link, button, filter, range control, row and heatmap day reachable and operable with the keyboard alone, in an order that follows the visual reading order.
3. THE Dashboard_Page and THE Grimoire_Page SHALL give every interactive element and every informative icon an accessible name.
4. THE Dashboard_Page and THE Grimoire_Page SHALL mark purely decorative art (scene layers, wraith, bats, props) as hidden from assistive technology, with an empty `alt` or `aria-hidden="true"`.
5. THE Dashboard_Page and THE Grimoire_Page SHALL use live regions only for a new Latest_Result announcement, a changed Grimoire result count, and load errors, and SHALL NOT announce animation frames.
6. WHEN the learner presses "/" while focus is not in a text field, THE Grimoire_Page SHALL move focus to the search field.

### Requirement 5: Scene art and assets

**User Story:** As a learner, I want the moonlit graveyard to look like the approved v3 art, so that the product feels like Counterspell rather than a generic admin page.

#### Acceptance Criteria

1. THE Scene_Stage SHALL stack the layers from `web/static/art/scene/` in the z-order, left/top percentages, width percentages, static opacities and transform origins listed in `ANIMATION-NOTES.md`.
2. THE Scene_Stage SHALL use the painted WebP layers for sky, moon, fog, trees, graves and spirit smoke, and the SVG files `06a`–`06d` for bats.
3. THE Scene_Stage SHALL clip overflowing layers (`overflow: hidden`) and SHALL declare `container-type: inline-size` so that bat travel uses container width.
4. THE Scene_Stage SHALL select the larger asset variant (for example `01-sky-2560.webp`, `02-moon-1600.webp`, `03a-tree-left-1440.webp`) through `srcset` for wide or high-density displays, as listed in `ANIMATION-NOTES.md`.
5. THE Hero SHALL show a Scene_Stage scaled to cover the art zone with a crop anchor that keeps the moon, the left tree and the spirit smoke visible, plus the `wraith-pale` creature from `web/static/art/creatures/`.
6. THE Header_Band SHALL show a Scene_Stage scaled to cover the art zone, plus the `wraith-green` creature from `web/static/art/creatures/`.
7. THE Hero and THE Header_Band SHALL fade the art zone into the opaque surface with a mask before the text zone starts.
8. THE Dashboard_Page and THE Grimoire_Page SHALL use only approved art from `web/static/art/` and clean SVG shapes, and SHALL NOT include generated replacement art.
9. THE Dashboard_Page and THE Grimoire_Page SHALL contain no `<video>` element and SHALL reference no `.webm` or `.mp4` file.

### Requirement 6: Motion budget

**User Story:** As a learner, I want the atmosphere to move gently without competing for my attention, so that the pages feel alive but calm.

#### Acceptance Criteria

1. THE Scene_Stage SHALL animate only `transform` and `opacity`, plus `filter: brightness` on the moon layer, using the keyframes in `ANIMATION-NOTES.md`.
2. THE Scene_Stage SHALL run each fog drift with a duration of at least 12 s, keeping the keyframes unchanged and the far, mid and near layers in the stated parallax order.
3. THE floating wraith SHALL loop over 8 s with a vertical travel between 6 px and 10 px.
4. THE Scene_Stage SHALL schedule bats so that at most one near bat crosses the stage at a time and a near-bat crossing starts about once every 11 s.
5. WHERE a candle prop glows, THE candle glow SHALL vary opacity over a 4 s cycle.
6. WHERE a lantern prop is shown, THE lantern SHALL sway over a 6 s cycle with a maximum rotation of ±2°, and SHALL sit clear of the Candle_Ledger range controls.
7. THE Familiar SHALL idle with a vertical bob of at most 4 px over a cycle of about 5 s.
8. THE Dashboard_Page and THE Grimoire_Page SHALL each run at most one Scene_Stage plus at most three other Decorative_Loop groups at the same time.
9. THE Dashboard_Page and THE Grimoire_Page SHALL set `will-change: transform` only on animated layers.
10. THE Dashboard_Page and THE Grimoire_Page SHALL keep heatmap cell colours static and SHALL show a solved flame flicker only on row hover or focus.

### Requirement 7: Reduced motion and pausing

**User Story:** As a motion-sensitive learner, I want all looping motion to stop when I ask for reduced motion, so that the pages are comfortable to use.

#### Acceptance Criteria

1. WHILE Reduced_Motion is active, THE Dashboard_Page and THE Grimoire_Page SHALL run no Decorative_Loop and no Familiar_Reaction.
2. WHILE Reduced_Motion is active, THE Scene_Stage SHALL show the still composition defined in the `prefers-reduced-motion` section of `ANIMATION-NOTES.md`: moon glow at opacity 0.55, fog, trees and smoke untransformed, spirit-smoke ghost copy and distant bats hidden, near bats shown in the mid-wing frame `06b` and parked at 60 % of container width.
3. WHILE Reduced_Motion is active, THE Familiar SHALL show its static still for the current mood together with its status text.
4. WHILE a Scene_Stage is outside the viewport, THE Scene_Stage SHALL pause its animations with `animation-play-state: paused`, detected through an `IntersectionObserver`.
5. WHILE `document.hidden` is true, THE Dashboard_Page and THE Grimoire_Page SHALL pause every Decorative_Loop.
6. WHEN the Scene_Stage re-enters the viewport and the document is visible and Reduced_Motion is inactive, THE Scene_Stage SHALL resume its animations.

### Requirement 8: Image loading without layout shift

**User Story:** As a learner on a slow connection, I want the pages to load without jumping, so that I can start reading at once.

#### Acceptance Criteria

1. THE Dashboard_Page and THE Grimoire_Page SHALL load every image except the scene sky with `loading="lazy"` and `decoding="async"`.
2. THE Dashboard_Page and THE Grimoire_Page SHALL reserve each image's box with explicit `width` and `height` attributes or a CSS `aspect-ratio`, so that image loading causes no layout shift.
3. WHILE scene layers load, THE Scene_Stage SHALL show the sky placeholder colour `#0d1214`.
4. IF a scene image fails to load, THEN THE Scene_Stage SHALL keep the placeholder colour and the remaining layers, and the text zone SHALL remain fully readable and usable.

### Requirement 9: Familiar on the Dashboard

**User Story:** As a learner, I want the Familiar to tell me how my latest submission went, and to react only when something really happened, so that its personality never misleads me.

#### Acceptance Criteria

1. WHEN the Dashboard_API response has a Latest_Result, THE Familiar speech bubble SHALL state the Latest_Result's verdict in words and the problem title (or the recorded `problem_slug` when catalogue metadata is absent).
2. WHERE the Latest_Result has a `familiar_mood` value, THE Familiar SHALL show the approved mood still matching that value (1 Furious … 5 Laughing).
3. IF the Latest_Result has no `familiar_mood` value, THEN THE Familiar SHALL show the neutral orange body still and SHALL NOT display a mood name.
4. WHEN the Dashboard_Page loads a Latest_Result whose id differs from the Seen_Result_Marker, THE Familiar SHALL play one Familiar_Reaction of 800–1200 ms and SHALL then store that id as the Seen_Result_Marker.
5. WHEN the Dashboard_Page loads a Latest_Result whose id equals the Seen_Result_Marker, THE Familiar SHALL idle without a Familiar_Reaction.
6. THE Familiar SHALL change mood or play a Familiar_Reaction only in response to a change of the Latest_Result, and SHALL NOT change mood or react on a timer.
7. IF the Dashboard_API response has no Latest_Result, THEN THE Familiar SHALL show the sleeping empty state of Requirement 14 with no Familiar_Reaction.
8. THE Familiar speech bubble SHALL stay inside the Hero art zone and SHALL NOT overlap navigation, buttons or the text zone.
9. THE Familiar SHALL expose a text equivalent of its state (verdict and mood name when known) to assistive technology.

### Requirement 10: Dashboard Hero

**User Story:** As a learner, I want one clear next ritual at the top of the dashboard, so that I can start practising without choosing.

#### Acceptance Criteria

1. THE Hero SHALL show the page title, the featured problem title, its difficulty chip, at most one concept chip, one reason sentence, a "Start practice" primary button and a "Random unsolved" secondary button.
2. WHEN `review_summary` is present, THE Hero SHALL feature the review challenge and SHALL label it as spaced review; otherwise THE Hero SHALL feature the first suggested challenge.
3. WHEN the learner activates "Start practice", THE Dashboard_Page SHALL navigate to `/problems/{slug}` of the featured problem.
4. WHEN the learner activates "Random unsolved", THE Dashboard_Page SHALL request the Catalogue_API and navigate to one problem chosen uniformly at random from problems whose `status` is `unattempted` or `attempted`.
5. IF no unsolved problem exists or the Catalogue_API request fails, THEN THE Dashboard_Page SHALL keep the learner on the page and SHALL show a plain-text message next to the button.
6. WHERE `review_summary.due_count` is greater than 0, THE Hero SHALL show a supporting line with the number of reviews due now.
7. IF no featured problem exists (no review challenge and no suggestion), THEN THE Hero SHALL show the first-spell invitation of Requirement 14 with a link to the Grimoire_Page.
8. WHILE the viewport is 1440×900, THE Hero SHALL be 1200 px wide and 260–280 px high, with 32 px padding, a text zone of about 55 % and an art zone of about 45 % of the width, buttons 40–44 px high, and at least 24 px between the buttons and the bottom edge.

### Requirement 11: Dashboard stats strip

**User Story:** As a learner, I want my progress at a glance in one strip, so that I can see where I stand without reading several cards.

#### Acceptance Criteria

1. THE Dashboard_Page SHALL show one stats strip with four statistics (spells solved, day streak, active days in the trailing 12 months, reviews due) and one difficulty breakdown, each with its approved prop icon (grimoire, candle, crystal ball, hourglass).
2. THE stats strip SHALL show each primary statistic in JetBrains Mono at 28–32 px with a text label.
3. WHERE `solved.published_total` is present, THE stats strip SHALL show spells solved as "`solved.total` / `solved.published_total`"; otherwise THE stats strip SHALL show `solved.total` alone.
4. THE stats strip SHALL derive active days as the number of `activity_stats` dates within the trailing 12 UTC months before today.
5. THE difficulty breakdown SHALL show Easy, Medium and Hard solved counts as labelled numbers and as segments whose widths are proportional to those counts.
6. THE difficulty breakdown SHALL be visually distinct from a completion bar: its segments SHALL fill only the breakdown's own width and SHALL be labelled "Solved by difficulty".
7. WHEN all three difficulty counts are 0, THE difficulty breakdown SHALL show an empty track with the text "No spells solved yet" and no coloured segments.
8. THE stats strip SHALL show a reviews-due value of 0 when `review_summary` is null.

### Requirement 12: Candle ledger heatmap

**User Story:** As a learner, I want a readable practice heatmap with exact details for each day, so that I can see my consistency and check any day.

#### Acceptance Criteria

1. THE Candle_Ledger SHALL render a grid with Monday-to-Sunday rows, one column per week, an intensity legend from "Unlit" to "Blazing", and range controls for 3 months, 6 months and 1 year.
2. THE Candle_Ledger SHALL default to 6 months on viewports of 768 px and wider, and to 3 months on viewports below 768 px.
3. THE Candle_Ledger SHALL compute each cell's intensity from `activity_stats[].distinct_problems` for that UTC date, and SHALL show dates absent from `activity_stats` as unlit.
4. THE Candle_Ledger SHALL position each month label above the week column that contains the first day of that month in the displayed range.
5. THE Candle_Ledger SHALL render cells at 20–22 px for the 6-month range and 10–12 px for the 1-year range.
6. THE Candle_Ledger SHALL mark today's cell with an ember ring that differs in shape from both intensity fills and the keyboard focus outline.
7. WHEN a day cell receives hover, keyboard focus or a touch tap, THE Candle_Ledger SHALL show a tooltip with the UTC date, the number of distinct problems practised, the number of accepted solutions (`accepted_submits`) and, where `attempts` is present, the number of attempts.
8. WHEN a day cell has focus, THE Candle_Ledger SHALL move focus to the adjacent day with the arrow keys and to the first and last displayed day with Home and End.
9. THE Candle_Ledger SHALL provide a text alternative list of active days with the same facts as the tooltips, reachable by keyboard and screen reader.
10. THE Candle_Ledger SHALL show a summary line built from the number of active days in the selected range.
11. THE Candle_Ledger SHALL keep the UTC day boundaries, leap-year, month-boundary and year-boundary behaviour of the existing `heatmap.ts` model.
12. WHEN `activity_stats` is empty, THE Candle_Ledger SHALL show the no-activity empty state of Requirement 14 in place of the grid summary.

### Requirement 13: Dashboard lower sections

**User Story:** As a learner, I want my weak concepts, latest submissions and next challenges in compact rows, so that I can act on them in one click.

#### Acceptance Criteria

1. THE Dashboard_Page SHALL lay out the Candle_Ledger panel and the recent-submissions panel side by side at a width ratio of about 62:38 on wide viewports.
2. THE Candle_Ledger panel SHALL show "Concepts to revisit" as chips with the concept name and `failure_count`.
3. WHEN the learner activates a concept chip, THE Dashboard_Page SHALL navigate to `/problems?concept={slug}`.
4. THE recent-submissions panel SHALL list `recent_judged_submissions` as rows of 60 px height, each with the problem title, language, `passed`/`total` test counts when present, the verdict in words with a verdict icon, and the finish time.
5. WHERE a row's `ghost_found` value is true, THE recent-submissions row SHALL show a "ghost counterexample" marker with a ghost icon and text.
6. WHERE `active_submissions` is not empty, THE recent-submissions panel SHALL show each active row with its lifecycle status in words and no verdict.
7. THE recent-submissions panel SHALL link to the full history page at `/dashboard/submissions`.
8. THE Dashboard_Page SHALL show each suggested challenge other than the featured problem as a separate clickable row with title and difficulty.
9. WHEN `weak_concepts` is empty, THE Candle_Ledger panel SHALL omit the "Concepts to revisit" group.

### Requirement 14: Dashboard loading, empty and error states

**User Story:** As a learner, I want each part of the dashboard to tell me clearly when it is loading, empty or broken, so that I never mistake a missing value for zero progress.

#### Acceptance Criteria

1. WHILE the Dashboard_API request is in flight, THE Dashboard_Page SHALL show Skeletons matching the Hero, stats strip, Candle_Ledger and recent-submissions layouts.
2. WHEN the Dashboard_API returns 401 or the session is signed out, THE Dashboard_Page SHALL show the existing signed-out message with a sign-in link.
3. IF the Dashboard_API request fails for a network, server or contract reason, THEN THE Dashboard_Page SHALL show a themed error message in plain text and a "Try again" button that repeats the request.
4. WHEN `activity_stats` is empty, THE Dashboard_Page SHALL show an unlit candle and an invitation to practise the first spell, linking to the Grimoire_Page.
5. WHEN `recent_judged_submissions` and `active_submissions` are both empty, THE recent-submissions panel SHALL show the sleeping Familiar and an invitation to run code.
6. WHEN `suggested_challenges` is empty and `review_summary` is null, THE Hero SHALL show the first-spell invitation instead of a featured problem.
7. THE Dashboard_Page SHALL keep loading, empty and error states inside each panel's final box size.

### Requirement 15: Grimoire catalogue layout and rows

**User Story:** As a learner, I want the catalogue grouped by school with clear rows, so that I can find a spell to practise.

#### Acceptance Criteria

1. THE Grimoire_Page SHALL show the Header_Band with the page title, the supporting line "Every published spell, grouped by school of magic.", and a progress line.
2. WHERE the caller is signed in and `total_published` is present, THE Header_Band progress line SHALL read "N of M spells mastered", where N is the count of problems with `status = 'solved'` and M is `total_published`.
3. WHERE the caller is anonymous, THE Header_Band SHALL omit the progress line and SHALL show the count of published spells.
4. THE Grimoire_Page SHALL group rows by `track`, in Catalogue_API order, under collapsible school headers that show the school name, the solved/total count for that school and a mini progress bar labelled with the same count.
5. THE Grimoire_Page SHALL render each problem row 58–64 px high with the Status_Icon, the title at 14–15 px, topic chips from `concepts`, and the difficulty label right-aligned.
6. WHEN the learner activates any part of a problem row, THE Grimoire_Page SHALL navigate to `/problems/{slug}`, and the row SHALL be a single link with one tab stop.
7. THE Grimoire_Page SHALL sort rows within a school with unsolved problems first, then by Catalogue_API order, and SHALL label the sort ("Sorted: unsolved first").
8. THE Grimoire_Page SHALL show a schools sidebar with an "All spells" entry and one entry per track with solved/total counts, and a topics list with per-concept problem counts that shows the first three topics and a "Show all topics" control that expands the full list.
9. WHERE the caller is signed in and the Dashboard_API returns a streak, THE sidebar SHALL show a candle streak nudge with `streak.current_days`; otherwise THE sidebar SHALL omit the nudge.
10. THE Grimoire_Page SHALL show a "Continue" primary button and a "Random unsolved" secondary button beside the toolbar.

### Requirement 16: Grimoire status icons

**User Story:** As a learner, I want status icons that clearly mean unsolved, attempted or solved, so that nothing looks locked or dead.

#### Acceptance Criteria

1. THE Grimoire_Page SHALL show an unlit candle Status_Icon for `unattempted`, a smouldering candle Status_Icon for `attempted`, and a lit candle Status_Icon for `solved`.
2. THE Status_Icon set SHALL use no padlock, keyhole, chain or tombstone shape.
3. THE Grimoire_Page SHALL give each Status_Icon an accessible name ("Not attempted", "Attempted", "Solved") and a tooltip with the same text on hover and focus.
4. WHEN `status` is null (anonymous caller), THE Grimoire_Page SHALL show the unlit candle with the accessible name "Sign in to track progress".
5. THE three Status_Icons SHALL differ in shape (flame absent, smoke wisp, flame) as well as colour.

### Requirement 17: Grimoire search and filters

**User Story:** As a learner, I want to see and clear the filters I have set, so that I always know why the list shows what it shows.

#### Acceptance Criteria

1. THE Grimoire_Page SHALL provide a search field, a difficulty choice (All, Easy, Medium, Hard), a status choice (Any, Unsolved, Solved), a school choice and topic choices.
2. THE Grimoire_Page SHALL match search text case-insensitively against problem titles, track names and concept names.
3. WHILE at least one part of the Filter_State differs from its default, THE Grimoire_Page SHALL show one Filter_Chip per active part, each with a remove control that has an accessible name, and a "Clear all" control.
4. WHEN the learner activates "Clear all", THE Grimoire_Page SHALL reset the Filter_State to its defaults.
5. THE Grimoire_Page SHALL show the number of matching spells as text and SHALL announce a changed count through a polite live region.
6. WHILE search text is non-empty, THE Grimoire_Page SHALL expand every school that contains at least one matching row.
7. WHEN the Grimoire_Page loads with a `concept` query parameter that matches a catalogue concept slug, THE Grimoire_Page SHALL select that topic in the Filter_State.
8. IF the `concept` query parameter matches no catalogue concept, THEN THE Grimoire_Page SHALL ignore the parameter and show the unfiltered list.
9. WHEN the learner activates "Random unsolved", THE Grimoire_Page SHALL navigate to one problem chosen uniformly at random from loaded problems whose `status` is `unattempted` or `attempted`.
10. IF no problem qualifies for "Random unsolved" or "Continue", THEN THE Grimoire_Page SHALL disable that button and give the reason as its accessible description.

### Requirement 18: Grimoire loading, empty and error states

**User Story:** As a learner, I want the catalogue to show clear loading, empty and error states, so that I know whether there are no matches or something broke.

#### Acceptance Criteria

1. WHILE the Catalogue_API request is in flight, THE Grimoire_Page SHALL show Skeleton rows and Skeleton sidebar entries matching the final layout.
2. WHEN the Filter_State matches no problem, THE Grimoire_Page SHALL show an empty grimoire illustration, the text "No spells match these filters" and a "Clear filters" button.
3. WHEN the Catalogue_API returns an empty `problems` list with the default Filter_State, THE Grimoire_Page SHALL show an empty grimoire state saying that no spells are published yet.
4. IF the Catalogue_API request fails, THEN THE Grimoire_Page SHALL show a themed error message in plain text and a "Try again" button that repeats the request.
5. IF the Dashboard_API request used for the streak nudge or "Continue" fails, THEN THE Grimoire_Page SHALL omit the nudge, disable "Continue", and keep the catalogue usable.

### Requirement 19: Additive API extensions

**User Story:** As Brighton, I want the few missing facts added to the existing APIs without breaking any client, so that the new pages show real data instead of guesses.

#### Acceptance Criteria

1. THE Dashboard_API SHALL add `solved.published_total` (count of problems with `publication_state = 'published'`) to the response, computed inside the existing single dashboard statement.
2. THE Dashboard_API SHALL add `attempts` to each `activity_stats` item, equal to the number of the owner's completed Run and Submit rows finished on that UTC date.
3. THE Dashboard_API SHALL add a nullable `familiar_mood` (1–5) to each `recent_judged_submissions` item, read from the owner's `submissions.familiar_mood`.
4. THE Dashboard_API SHALL add a boolean `ghost_found` to each `recent_judged_submissions` item, true when that submission has a stored `run_events` row of type `ghost`.
5. THE Catalogue_API SHALL add `total_published` (count of all published problems, independent of filters and of `LIST_CAP`) to the `GET /api/problems` response.
6. THE Dashboard_API and THE Catalogue_API SHALL keep every existing field with its existing name, type and meaning, so that a client built before this spec parses the extended response without change.
7. THE Dashboard_API SHALL constrain every new user-scoped value by the authenticated `UserId` before grouping or joining, and SHALL expose no hidden test data, ghost input, source code or other learner's data.
8. THE web contract parsers in `web/src/lib/dashboard/types.ts` and the Grimoire catalogue parser SHALL accept responses with or without each new field and SHALL reject a new field with an out-of-range value.
9. THE extensions SHALL ship with Rust unit tests and `pg_` database tests for ownership, counts and the absent-value cases, and with web parser tests.

### Requirement 20: Responsive layout

**User Story:** As a learner on a laptop, tablet or phone, I want both pages to adapt deliberately, so that nothing is cramped or hidden.

#### Acceptance Criteria

1. WHILE the viewport is wide, THE Dashboard_Page and THE Grimoire_Page SHALL use the full approved layout with a maximum content width of 1200 px.
2. WHILE the viewport is standard, THE Dashboard_Page and THE Grimoire_Page SHALL keep the wide layout with narrower outer margins.
3. WHILE the viewport is tablet, THE Dashboard_Page SHALL stack the Candle_Ledger panel and the recent-submissions panel vertically, and THE Grimoire_Page SHALL place the schools and topics sidebar in a collapsible disclosure above the catalogue.
4. WHILE the viewport is mobile, THE Dashboard_Page and THE Grimoire_Page SHALL use a single column with 16 px page padding and interactive targets at least 44×44 px.
5. WHILE the viewport is mobile, THE Hero SHALL show the art zone above the text zone, and THE Familiar speech bubble SHALL stay inside the art zone or appear as a text line directly below it.
6. WHILE the viewport is mobile, THE stats strip SHALL wrap into a two-column grid with the difficulty breakdown on its own row.
7. THE Dashboard_Page and THE Grimoire_Page SHALL show no horizontal page scrolling at 390 px, 1024 px and 1440 px viewport widths.

### Requirement 21: Favicon and manifest

**User Story:** As a learner, I want the skull icon in my browser tab and on my home screen, so that Counterspell is easy to spot.

#### Acceptance Criteria

1. THE app shell `web/src/app.html` SHALL link the skull favicon PNGs `08-skull-favicon-16.png`, `-32.png` and `-64.png` as `rel="icon"` with matching `sizes`, and `08-skull-favicon-128.png` or larger as `rel="apple-touch-icon"`.
2. THE web manifest `web/static/manifest.webmanifest` SHALL list the skull favicon PNGs at 128, 256 and 512 px with correct `sizes` and `type` values.
3. THE app SHALL keep `web/static/favicon.ico` in place as a fallback.
4. THE Content Security Policy and static file serving SHALL allow the favicon and manifest icon files to load from the same origin.

### Requirement 22: Deferred and excluded items

**User Story:** As Brighton, I want the deferred items named, so that nobody builds them before the 5 Dec 2026 deadline.

#### Acceptance Criteria

1. THE spec SHALL treat draggable dividers, the mobile tabbed workspace, persisted filters (Filter_State kept across visits or after returning from the workspace), and an atmospheric-animations on/off setting as deferred until after 5 Dec 2026.
2. THE spec SHALL treat the workspace page (`/problems/[slug]`) as out of scope.
3. THE Dashboard_Page and THE Grimoire_Page SHALL use GSAP only inside the existing Familiar code, and SHALL implement scene motion with CSS and SVG only.
4. THE spec SHALL leave `.kiro/specs/dashboard-redesign/` unchanged.

### Requirement 23: Verification

**User Story:** As Brighton, I want test evidence and screenshots before the spec is called done, so that I can review the result against the references.

#### Acceptance Criteria

1. THE implementation SHALL follow strict TDD per `.kiro/steering/tdd-and-quality.md`, with vitest unit and component tests for view models, parsers, the Seen_Result_Marker logic, filter logic, Status_Icon names, heatmap keyboard navigation and every loading, empty and error state.
2. THE implementation SHALL include tests that assert no Decorative_Loop runs and no Familiar_Reaction plays under Reduced_Motion, and that loops pause when `document.hidden` is true or the Scene_Stage is off-screen.
3. THE implementation SHALL include automated accessibility checks of both pages for names, roles, focus order and contrast.
4. THE implementation SHALL pass `cd web && npm run check && npm run build && npm run test`, and, for Rust changes, `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets --all-features --locked -- -D warnings` and `cargo test --workspace --all-features --locked`.
5. THE final task SHALL capture screenshots of both pages at 1440×900, at 1024 px width and at 390 px width, plus a Reduced_Motion capture, and SHALL compare them with the three reference images, listing every intentional difference (Geist titles, real data, omitted unavailable fields).
6. THE implementation SHALL be split into tasks small enough to implement one at a time with TDD, ordered so that both pages work after each task.

## Open questions for Brighton

Each question has an assumed default. Work proceeds on the default until Brighton answers.

**Approved defaults (Brighton, 2 Dec 2026, message t286u):** Brighton approved every default below. Work proceeds on each default as written. `LIST_CAP` stays at 200 (question 10).

1. **Difficulty colours.** The references colour Easy green, Medium amber and Hard red. `docs/palette.md` and the old DR-7.3 reserve green for success and red for failures, and say Hard must not be red. *Default:* difficulty uses text labels plus neutral tokens (Easy `--accent-moss`, Medium `--accent-candle`, Hard `--info` steel), never `--success` or `--danger`. The current Grimoire code (`DIFF_COLORS` in `web/src/routes/problems/+page.svelte`) uses success and danger and will be changed.
2. **Familiar mood source on the dashboard.** The dashboard has no mood today. *Default:* add `familiar_mood` to `recent_judged_submissions` (Requirement 19.3) and show the matching approved still; when it is null, show the neutral orange body with the verdict text and no mood name. The dashboard does not compute a mood from the verdict itself.
3. **Grimoire row description line** ("Largest haul from non-adjacent marks" in the mockup). No summary field exists in the catalogue table, packs or API. *Default:* omit the line. Adding it would need a new pack field, importer change and an additive `summary` field; that is pack content work and is not planned before 5 Dec.
4. **"NEW" badge.** No field supports it. *Default:* omit.
5. **Grimoire "Continue" target.** *Default:* the newest problem in the Dashboard_API `recent_submissions` whose catalogue status is `attempted`; if none, the first `unattempted` problem in catalogue order; disabled for anonymous visitors.
6. **New-result detection.** The dashboard does not stream run events. *Default:* compare the Latest_Result id with a Seen_Result_Marker in local storage per user, on page load only; no polling. On the very first visit (no marker), store the id and play no reaction, so that an old result never looks new.
7. **Sleeping Familiar.** No sleeping art exists, and Brighton's 15 Nov rule forbids drawing new faces over the pumpkin. *Default:* the neutral orange body still at reduced brightness (CSS filter on the still, not an animation) with the caption "The Familiar is asleep until your first run."
8. **Unlit candle and status icons.** No unlit-candle art exists in `web/static/art/objects/` (only lit `candle-flame` and `candle-corpse-light`). *Default:* draw the three Status_Icons and the empty-state unlit candle as clean inline SVG shapes in the Steel Night tokens.
9. **Reviews "due tomorrow".** The mockup line needs a future due count the API does not have. *Default:* show only "N reviews due" for reviews due now; no extension.
10. **Catalogue cap.** `LIST_CAP` is 200 rows, and the repository has about 240 pack folders. If more than 200 problems are published, the Grimoire would silently drop rows. *Default:* add `total_published` (Requirement 19.5) and, if `total_published` exceeds the rows returned, show a plain notice that the list is truncated. Raising `LIST_CAP` is left to Brighton.
11. **Raven and extra props on the Grimoire band.** The v3 notes mention a pecking raven; the brief names only `wraith-green`. *Default:* `wraith-green` only, to stay inside the loop cap (Requirement 6.8).
12. **Loop cap number.** The brief says "cap simultaneous decorative loops" without a number. *Default:* one Scene_Stage plus at most three other loop groups per page (Requirement 6.8): on the dashboard, the floating wraith, the Familiar idle bob and the lantern; on the Grimoire, the floating wraith and the sidebar candle glow.
