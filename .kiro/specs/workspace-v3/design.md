# Design: workspace-v3

## Overview

This design rebuilds the problem workspace (`/problems/[slug]`) to the approved v3 look. The run lifecycle, the event contract, the Familiar mood rules, the hint ladder and the editor stay as they are. The work is mostly in the web view layer. It adds small pure view models, re-composes the page into three columns, and connects to the spec-1 shared modules for motion, scene, type, skeletons, the reaction marker and icons.

Authoritative inputs, in priority order: `docs/design-refs/workspace-v3/BRIEF.md`, this spec's `requirements.md`, `.kiro/steering/workspace-v3.md`, `web/static/art/scene/ANIMATION-NOTES.md`, `refs/refinement-review-2026-12-01.md` (items 1–3, 9–12), then `refs/workspace-v3.png`. Every value in the mockup (code, rows, timings, speech, guesses, "O(1) space", the green "Easy" chip) is illustrative only.

The design reads the current code as of 2 Dec 2026. Facts that shape it:

- `WorkspaceShell.svelte` (639 lines) already owns the run session, Familiar preferences, the one-per-run speech request, the authored hint ladder, console auto-open, live announcements and the stage-4 atmosphere gate (`monaco-ready` mark plus a 30 s fallback). Its layout uses `desktop` (≥ 1200 px), `tablet` drawers and `narrow` stacking from `layout-mode.svelte.ts`.
- `runs/reducer.ts` builds `RunStreamState` from events. On `done` it sets `status: 'completed'` and on `error` it maps the code to a status, so the stream state does not remember which pipeline stage was reached. The pipeline needs that, so the reducer gains one additive field (`stage`).
- `api/hints.ts` parses `{ rung, body }` from `POST /api/hints` but drops `next_rung`, which the server already returns (`crates/server/src/hints/handlers.rs`, `HintView.next_rung`). There is no web caller for `GET /api/hints?submission_id=`, whose body is `{ ladder: [{rung, body}], ai: [...], next_rung, quota }`.
- `submissions/client.ts` `loadSubmissionHistory(cursor?)` sends only `before`. Items carry `lang`, `mode`, `status`, `verdict`, `passed`, `total`, `created_at`, `finished_at` (via `parseSubmissionFields`).
- `familiar/mascot/Mascot.svelte` draws mood stills through `/familiar/jack-o-lantern.svg`. That SVG has five `<image>` layers pointing at the 1024 × 1024 mood WebPs (about 150 KB each, about 780 KB together). The bursts are GSAP timelines: crack-and-burst 900 ms, laugh ring 100 ms delay + 700 ms. `familiar-state.ts` already keeps `live` (true only for a mood that arrived live).
- `bits-ui` 2.14 is a dependency. `fast-check` is added by spec-1 T11.

### Working assumptions

Until Brighton answers, the design uses the default of every open question in `requirements.md` (listed again with new design questions in "Open questions"). In short: wait for spec-1 shared modules; no event contract change ("Running tests (n done)" on Submit); no live clock; placeholder rows on Run only; approve the additive `?problem=` filter; approved orange pumpkin still on the art band; structured constraints and samples replace the statement's own sections; a live-result extension to `seen-result.ts`; the guess line stays labelled; Run/Submit disabled until the editor is ready; the rail moves under the editor on tablet; only the rail scene animates fully; four hint rungs with `next_rung: null` as the end.

### What changes, in one list

1. **Pure view models (new, no Svelte imports):** `workspace/pipeline.ts`, `workspace/result-rows.ts`, `workspace/outcome.ts`, `workspace/spell-view.ts`, `workspace/run-gate.ts`, `workspace/viewport.ts`, `workspace/announce.ts`, `workspace/efficiency-view.ts`, `workspace/ghost-card.ts`, `workspace/submission-rows.ts`, `familiar/complexity-meter.ts`, `familiar/familiar-still.ts`, `motion/loop-budget.ts` (workspace file next to the spec-1 motion core).
2. **Additive extensions of existing modules:** `runs/reducer.ts` (`stage`), `api/hints.ts` (`nextRung`, `loadRevealedHints`), `submissions/client.ts` (`problem` option), `workspace/hint-ladder.ts` (`hydrate`, `markComplete`).
3. **Extensions of spec-1 modules (named in the requirements):** `SceneStage` variants `rail` and `foot` plus `still` and `fogDrift` props; `seen-result.ts` `decideLiveReaction`; verdict icons next to `CandleStatusIcon`; contrast table rows; source and CSS motion guards cover workspace files.
4. **Components:** `WorkspaceShell.svelte` keeps its script logic and gets new markup built from new column components. The tablet drawers are removed. New: `WorkspaceToolbar`, `ProblemPane`, `SpellTab`, `HintsTab`, `SubmissionsTab`, `ArtBand`, `EditorColumn`, `EditorSkeleton`, `RunPipeline`, `ResultsTabs`, `TestResultsTab`, `EfficiencyTab`, `GhostHuntTab`, `FamiliarRail`, `RailFamiliar`, `ComplexityMeter`, `GhostEngineCard`, `MobileRunBar`, `WorkspaceSkeleton`, `WorkspaceError`, `VerdictIcon`.
5. **Assets:** resized mood stills (256 and 512 px WebP) derived from the approved paintings; nothing new is painted or generated.
6. **Server (conditional, Requirement 28):** an optional `problem` query parameter on `GET /api/submissions`.

## Architecture

```mermaid
flowchart TD
  subgraph Server["counterspell-server (unchanged except R28)"]
    PAPI["GET /api/problems/{slug}"]
    LAPI["GET /api/languages"]
    RAPI["POST /api/runs · /api/runs/ghost<br/>GET /api/runs/{id}"]
    SSE["GET /api/runs/{id}/events (SSE)"]
    HAPI["POST /api/hints · GET /api/hints"]
    SAPI["GET /api/submissions?problem= (R28)"]
    FAPI["POST /api/runs/{id}/familiar-hint<br/>GET/PATCH /api/me/familiar"]
  end
  subgraph Web["web/src/lib"]
    PW["workspace/ProblemWorkspace.svelte<br/>(load, 404, error, skeleton)"]
    WS["workspace/WorkspaceShell.svelte<br/>(orchestrator: run session, prefs,<br/>speech, ladder, announcer)"]
    RS["workspace/run-session.ts (kept)"]
    RD["runs/reducer.ts (+stage)"]
    VM["pure view models<br/>pipeline · result-rows · outcome · spell-view<br/>run-gate · efficiency-view · ghost-card<br/>complexity-meter · familiar-still · announce"]
    TB[WorkspaceToolbar]
    PP["ProblemPane<br/>SpellTab · HintsTab · SubmissionsTab · ArtBand"]
    EC["EditorColumn<br/>EditorPanel(kept) · EditorSkeleton · RunPipeline · ResultsTabs"]
    FR["FamiliarRail<br/>RailScene · RailFamiliar · ComplexityMeter · GuessBubble · GhostEngineCard"]
    S1["spec-1 shared: SceneStage · createMotion · loopsRunning/reactionAllowed<br/>Skeleton · page-type.css · seen-result · CandleStatusIcon"]
  end
  PAPI & LAPI --> PW --> WS
  RAPI & SSE --> RS --> RD --> WS
  WS --> VM
  WS --> TB & PP & EC & FR
  HAPI --> WS
  SAPI --> PP
  FAPI --> WS
  PP & EC & FR --> S1
```

### Data and event flow

1. `+page.js` starts `Promise.all([loadProblem, loadLanguages])` (kept). `ProblemWorkspace` resolves it, cancels on slug change (kept), and now distinguishes 404 (`ApiRequestError.status === 404`) from other failures (Requirement 7.2–7.3). While pending it renders `WorkspaceSkeleton` (Requirement 7.1).
2. `WorkspaceShell` receives `problem` and the filtered `languages` (kept). It owns one `RunSession`. Each snapshot (`RunSessionSnapshot`: `phase`, `mode`, `runId`, `stream`, `view`, `error`, `errorCode`) is stored in `runs` (`$state`). Every view model is a `$derived` of `runs` plus `problem`, so the UI can change only when the session publishes a new snapshot (Requirement 2.2).
3. The shell also keeps `previous: { view: RunView; mode } | undefined`, the last finished run, so the Test results tab can show "Previous run" rows until the new run's first `test` or terminal event (Requirement 15.9).
4. Column components receive props only. None of them fetches, except `SubmissionsTab` (which calls `loadSubmissionHistory` when first selected) and `HintsTab`'s callbacks, which go through the shell.
5. SSE replay, `Last-Event-ID`, dedupe by `seq` and the read-model fetch on finish stay in `runs/stream.ts` and `run-session.ts`, unchanged.

### Svelte 5 runes

- `$props()` for every component; prop interfaces live in the component's `<script lang="ts">` or a sibling `.ts` when shared.
- `$state` for shell-owned mutable state (`runs`, `previous`, `prefs`, `speech`, `ladder`, `problemTab`, `resultsTab`, `editorReady`, `editorError`, `retryAt`). `$state.raw` for parsed server objects that are replaced, never mutated (`RunView`, submission pages).
- `$derived` / `$derived.by` for every view model: `pipelineModel(...)`, `resultRows(...)`, `outcomeModel(...)`, `spellView(problem)`, `runGate(...)`, `meterModel(...)`, `familiarStill(...)`, `ghostCardModel(...)`, `announcement(...)`.
- `$effect` only at edges, each with cleanup: the existing load, speech, ladder and prefs effects; selecting the Console tab once on `compile_error`; the reaction decision on a new live terminal; the 429 countdown (one `setTimeout` that enables "Try again", which changes no displayed data value, Requirement 17.2); and the motion controller wiring (spec 1).

### What is kept, replaced and retired

| Module | Decision | Reason |
|---|---|---|
| `routes/problems/[slug]/+page.js`, `+page.svelte` | Kept. `<main>` loses its padding classes; the shell owns layout | Data warm path and SEO stay |
| `workspace/ProblemWorkspace.svelte` | Kept, extended: skeleton, 404 state, themed error with "Try again" | Requirement 7 |
| `workspace/WorkspaceShell.svelte` | Script logic kept; markup replaced by the column components; drawer code removed | One orchestrator, smaller children |
| `workspace/layout-mode.svelte.ts` | Replaced by `workspace/viewport.ts` (pure) plus CSS media queries; the file is deleted in the task that moves its tests to `viewport.test.ts` | New breakpoints 768/1024/1280; layout by CSS so the editor never remounts (Requirement 6.5) |
| `workspace/reduced-motion.svelte.ts` | Retired in favour of spec-1 `createMotion` once T16 is on `main`; its tests move to the motion-controller usage tests | One motion source |
| `workspace/ProblemPanel.svelte` | Replaced by `ProblemPane` + `SpellTab`; statement rendering code moves into `SpellTab` | Tabs and de-duplication |
| `workspace/HintPanel.svelte` | Replaced by `HintsTab` (same ladder model) | Requirement 10 |
| `workspace/TestPanel.svelte` | Replaced by `TestResultsTab` | Placeholder and previous rows |
| `workspace/RunControls.svelte` | Kept; restyled; the language `<select>` and buttons move into `WorkspaceToolbar` via props; `aria-keyshortcuts` added | Keyboard contract stays |
| `workspace/ConsolePanel.svelte`, `console-view.ts` | Kept; ConsolePanel becomes the Console tab body | Requirement 18 |
| `workspace/GhostPanel.svelte`, `AutopsyCard.svelte`, `ghost/shrink-playback.ts` | Kept; wrapped by `GhostHuntTab` | Requirement 20.3–20.4 |
| `workspace/StatusAnnouncer.svelte` | Kept; text now comes from `announce.ts` | Requirement 27.3 |
| `workspace/test-rows.ts` | Kept (`rowView`, `statusLabel`, `runOutcomeLabel`, `OUTPUT_DISPLAY_CHARS`) | Labels and truncation contract |
| `workspace/statement.ts`, `keyboard.ts`, `editor-session.ts`, `hint-ladder.ts` | Kept; `hint-ladder.ts` gains two functions | Contracts stay |
| `editor/*` (`MonacoEditor`, `monaco-loader`, `draft-store`, `crypt-theme`) | Kept; `EditorPanel` gains a `ready`/`failed` callback pair and a retry | Requirement 13 |
| `familiar/Familiar.svelte` | Replaced by `FamiliarRail` + `RailFamiliar`; its prefs/mute/hide and "How does it judge me?" markup moves into `FamiliarRail` | Rail layout |
| `familiar/mascot/*` (GSAP) | Kept; mounted by `RailFamiliar` only when a measured mood exists | GSAP stays inside the Familiar (Requirement 25.6) |
| `familiar/bubble/*`, `familiar/guess/*`, `familiar-state.ts` | Kept | Contracts stay |
| `familiar/AnimatedJacko.svelte`, `art/AnimatedArt.svelte` | Not imported by the workspace; files stay for other surfaces | No video (Requirement 22.10, 26.2) |

## Components and Interfaces

### Component tree

```
+page.svelte
└─ ProblemWorkspace { slug, pending, onready }
   ├─ loading → WorkspaceSkeleton
   ├─ not_found → WorkspaceError kind="not_found" (link /problems)
   ├─ error → WorkspaceError kind="error" { message, onretry }
   └─ ready → WorkspaceShell { problem, languages, sessionDeps?, familiarDeps?, hintDeps?, submissionsDeps?, atmosphere? }
      ├─ StatusAnnouncer { text }                       (one polite region)
      ├─ WorkspaceToolbar { problem, languages, lang, gate, onLang, onRun, onSubmit }
      ├─ div.ws-grid
      │  ├─ ProblemPane { tab, onTab, problem, hints, submissions, canHint, onRevealHint }
      │  │  ├─ Tabs (Bits UI): Spell | Hints | Submissions
      │  │  ├─ SpellTab { view: SpellView }  └─ ArtBand { canHint, onRevealHint }
      │  │  ├─ HintsTab { ladder, state, onNext, onRetry, signInHref }
      │  │  └─ SubmissionsTab { slug, load, refreshKey, filterSupported }
      │  ├─ EditorColumn
      │  │  ├─ EditorPanel (kept) | EditorSkeleton | editor error box
      │  │  ├─ RunPipeline { model: PipelineModel, reducedMotion }
      │  │  └─ ResultsTabs { tab, onTab, consoleCount }
      │  │     ├─ TestResultsTab { rows: ResultRowsModel, outcome: OutcomeModel | null, onRunAgain, failure }
      │  │     ├─ ConsolePanel (kept) { entries }
      │  │     ├─ EfficiencyTab { model: EfficiencyModel }
      │  │     └─ GhostHuntTab { stream, canRerun, onRerun, reducedMotion } → GhostPanel, AutopsyCard
      │  └─ FamiliarRail { still, meter, speech, prefs, guessSource, ghostCard, motion, onPrefs, onOpenGhost }
      │     ├─ RailScene → SceneStage variant="rail"
      │     ├─ RailFamiliar { still, reaction, muted, hidden, reducedMotion }   (overlay on the scene)
      │     ├─ SpeechBubble (kept) inside the scene box
      │     ├─ panel: heading, Mute, Hide, description, ComplexityMeter { model }, GuessBubble (kept), "How does it judge me?"
      │     └─ GhostEngineCard { model: GhostCardModel, motion, onOpen }
      └─ MobileRunBar { gate, onRun, onSubmit }        (rendered always; shown by CSS < 768 px)
```

### Layout (CSS only; no JavaScript layout switch)

The grid is defined once in `WorkspaceShell.svelte` styles with media queries, so changing viewport class never remounts the editor, the run session or the tabs (Requirement 6.5). `viewport.ts` exists for tests and for the few behaviours that need the class in script (none at launch; it documents the breakpoints that the CSS guard checks).

```ts
// web/src/lib/workspace/viewport.ts
export type ViewportClass = 'wide' | 'standard' | 'tablet' | 'mobile';
export const BREAKPOINTS = { tablet: 768, standard: 1024, wide: 1280 } as const;
export function viewportClass(width: number): ViewportClass; // ≥1280 wide, ≥1024 standard, ≥768 tablet, else mobile
```

| Class | Grid | Height | Notes |
|---|---|---|---|
| wide (≥ 1280; checked at 1440 × 900) | `grid-template-columns: 420px minmax(0,1fr) 300px`; areas `"pane editor rail"` | `height: calc(100dvh - var(--nav-h, 60px))`; toolbar 52 px; each column `overflow-y: auto`; body does not scroll | 420 + 300 leaves 720 px for the editor at 1440 |
| standard (1024–1279) | `360px minmax(0,1fr) 248px` | same | Compact rail: scene 200 px tall, Familiar 112 px, card text kept |
| tablet (768–1023) | `minmax(300px,40%) minmax(0,1fr)`; areas `"pane editor" "pane rail"` | page scrolls; editor column 70vh min 480 px | Rail content below the editor, scene 180 px tall |
| mobile (< 768) | one column: pane, editor column, rail | page scrolls; padding 16 px; targets ≥ 44 × 44 | Toolbar Run/Submit hidden; `MobileRunBar` fixed bottom with `padding-bottom: max(12px, env(safe-area-inset-bottom))`; page gets matching bottom padding |

Editor column at wide/standard: `display:flex; flex-direction:column`. Editor box `flex: 1 1 auto; min-height: 240px`; pipeline 40 px; results region `flex: 0 0 clamp(220px, 32vh, 300px)` with its own scroll. No art, no loops (Requirement 5.7, 13.8). The `workspace-ember` hairline under the toolbar stays static (Requirement 25.7).

Problem pane: tab list 46 px, then one scroll container. In the Spell tab the container is a flex column; the `ArtBand` is its last child with `margin-top: auto; flex: 0 0 150px`. With a short statement the band sits at the foot of the pane; with a long one it follows the content and scrolls with it, so it never takes reading space (Requirement 5.6). Under 640 px pane height the band shrinks to 96 px; the band is hidden on mobile below the constraints, keeping only its "Reveal a hint" button (art hidden, button kept).

Radius, spacing and control sizes follow refinement item 12: panel radius 12 px, button radius 6 px, standard button 40 px, mobile 44 px, row padding 12 px 16 px, section gap 24 px, icons 16–20 px.

### `WorkspaceToolbar.svelte`

```ts
interface ToolbarProps {
  problem: Pick<ProblemDetail, 'title' | 'track'>;
  languages: LanguageSummary[];      // already the intersection (run-gate.offeredLanguages)
  lang: string;
  gate: RunGate;                     // from run-gate.ts
  onLang(lang: string): void;
  onRun(): void;
  onSubmit(): void;
}
```

- Breadcrumb `<nav aria-label="Breadcrumb">`: `<a href="/problems">Grimoire</a> › {track.name} › <span aria-current="page">{title}</span>` (Requirement 12.1). The back arrow is part of the Grimoire link.
- Language picker: the existing `RunControls` select, labelled "Language", options `displayName`. Disabled when `languages.length === 0`.
- Shortcut hint text `Ctrl+Enter` in JetBrains Mono 13/20 `--text-muted`; Run button `aria-keyshortcuts="Control+Enter Meta+Enter"`, Submit `aria-keyshortcuts="Control+Shift+Enter Meta+Shift+Enter"` (Requirement 12.5).
- "Run samples" secondary (`--raised`, `--accent-moss-muted` border), "Submit" primary (`--accent-candle` background, `--bg` text) (Requirement 4.4). When `gate.enabled` is false both are `disabled` with `aria-describedby` pointing to the visible `gate.reason` text.
- The keyboard listener stays in the shell (existing `shortcutFor`); it returns early when `!gate.enabled` (Requirement 12.6).

### `run-gate.ts`

```ts
export interface RunGateInput {
  languagesOffered: number;
  editorState: 'loading' | 'ready' | 'failed';
  inProgress: boolean;
  sourceBytes: number;            // new TextEncoder().encode(code).length
  maxSourceBytes: number;         // selected LanguageSummary.maxSourceBytes
  retryAt: number | null;         // epoch ms after a 429, else null
  now: number;
}
export interface RunGate { enabled: boolean; reason: string | null }
export function runGate(i: RunGateInput): RunGate;
export function offeredLanguages(all: LanguageSummary[], enabled: readonly string[]): LanguageSummary[];
```

The first failing condition wins, in this order, with fixed reason text:
1. no language → "No language is enabled for this spell" (Requirement 7.5);
2. editor not ready → "The editor is still loading" (12.8);
3. in progress → "A run is in progress" (12.6);
4. too large → "Your code is {sourceBytes} bytes; the limit is {maxSourceBytes} bytes" (12.7);
5. rate limited → "Wait {s} s before running again" (17.2).

`offeredLanguages` keeps the Languages_API order and keeps only ids in `enabledLanguages` (moved out of `ProblemWorkspace` so it is testable; Requirement 12.2).

### `ProblemPane`, `SpellTab` and `spell-view.ts`

Tabs use Bits UI `Tabs` (`Tabs.Root`, `Tabs.List`, `Tabs.Trigger`, `Tabs.Content`) with `activationMode="automatic"` and `loop`. Bits UI implements the WAI-ARIA tabs pattern (roles, `aria-selected`, `aria-controls`, roving tab stop, Left/Right, Home/End), so no custom key model is written (Requirement 27.1). The same wrapper style is reused for `ResultsTabs`. Selected tab: `--text` label with a 2 px `--accent-candle` underline; unselected `--text-muted`. Selection is shown by text weight and underline shape, not colour alone (Requirement 4.6).

```ts
// web/src/lib/workspace/spell-view.ts
export interface SampleRow { call: string; expected: string }      // plain strings, JetBrains Mono
export interface SpellView {
  title: string;
  difficulty: Difficulty;
  concepts: string[];
  blocks: StatementBlock[];          // parseStatement output, de-duplicated
  samples: SampleRow[];
  constraints: string[];
  signature: string;                 // language-neutral: name, typed params, return type
  examplesFallback: 'statement' | 'none' | null; // Requirement 8.6
}
export function dedupeStatement(blocks: StatementBlock[], opts: { hasConstraints: boolean; hasSamples: boolean }): StatementBlock[];
export function formatSampleRow(signature: ProblemSignature, sample: { input: Json; expected: Json }): SampleRow;
export function spellView(problem: ProblemDetail): SpellView;
```

- `dedupeStatement` removes a heading block whose text, trimmed and case-folded, is `constraints` (when `hasConstraints`) or `examples`/`example` (when `hasSamples`), together with every following block until the next heading of the same or a higher level. All other blocks keep their order (Requirement 8.5).
- `formatSampleRow`: when `input` is an object keyed by parameter name, arguments are `JSON.stringify(input[param.name])` in `signature.parameters` order; when it is an array, its elements in order; the call is `${functionName}(${args.join(', ')})`, expected is `JSON.stringify(expected)`. The row renders as `{call} → {expected}` (Requirement 8.3). The implementer confirms the sample `input` shape from `api/types.ts` in the first task and the test fixtures follow it.
- Signature line: the language-neutral form from `ProblemDetail.signature` (function name, typed params, return type) in JetBrains Mono (Requirement 8.7).
- All text renders with Svelte `{}` interpolation. No `{@html}` anywhere in the workspace (Requirement 8.2, 10.8; checked by the source guard).
- Title: Geist 600 at the spec-1 `.type-featured-title` size (28/36) at wide and standard, `.type-section` (18/26) on mobile. Statement `.type-body` 15/24, `max-width: 62ch`. Section labels (Input, Output, Examples, Constraints, Signature) `.type-supporting` weight 600.
- Chips: difficulty chip with the spec-1 neutral tokens (Easy `--accent-moss`, Medium `--accent-candle`, Hard `--info`) and a text label plus the spec-1 shape marker (circle, diamond, triangle) (Requirement 4.8). This is an intentional difference from the mockup's green "Easy" chip. Concept chips `--raised` with `--text-muted`.
- Examples box rows and constraint chips use `--raised` with `--border` and `.type-code`; long values wrap with `overflow-wrap: anywhere` inside their own box (Requirement 8.8).

### `ArtBand.svelte`

```ts
interface ArtBandProps { canHint: boolean; onRevealHint(): void }
```

- `SceneStage variant="foot" still fogDrift` (spec-1 extension, see below) fills the band. The pumpkin is an `<img src="/art/familiar/jack-o-lantern-orange-192.webp" width="192" height="192">` rendered at 132 px, left 12 px, bottom −8 px, `alt=""`, `aria-hidden`, lazy.
- A top mask `mask-image: linear-gradient(to bottom, transparent 0, #000 40%)` fades the band into the opaque pane surface before any text (Requirement 9.1).
- "Reveal a hint" button: eye icon + text, `--raised` opaque background, `--accent-moss-muted` border, bottom-right 16 px (Requirement 9.2). Disabled with `aria-describedby` text "Run or submit once to unlock hints" while `canHint` is false (Requirement 9.4). On click the shell selects the Hints tab and calls `onNextHint` (Requirement 9.3).

### `HintsTab.svelte` and the ladder

```ts
interface HintsTabProps {
  phase: 'locked' | 'loading' | 'ready' | 'signed_out' | 'error';
  ladder: LadderState;                 // existing model
  complete: boolean;                   // next_rung === null
  onNext(): void;
  onRetry(): void;                     // retries the failed rung or the GET
  signInHref: string;                  // /login?next=/problems/{slug}
}
```

Additions to `api/hints.ts` (additive; existing callers unchanged):

```ts
export interface AuthoredHint { rung: number; text: string; nextRung: number | null } // nextRung read from `next_rung`, absent → null
export interface RevealedHints { ladder: { rung: number; text: string }[]; nextRung: number | null }
export function loadRevealedHints(submissionId: string, options?: RequestOptions): Promise<RevealedHints>; // GET /api/hints?submission_id=
```

Additions to `workspace/hint-ladder.ts`: `hydrate(state, revealed)` (marks the listed rungs revealed, in rung order) and `markComplete(state)`.

Flow (in the shell, replacing the current ladder effect):
- No finished run: `phase: 'locked'`, empty state "Run or submit once to unlock hints", no request (Requirement 10.1).
- A run finishes: a new ladder for that run id, then one `loadRevealedHints(runId)` (Requirement 10.2). Pending → Skeleton lines; success → `hydrate`; failure → the fixed retry line, ladder empty.
- Next hint: existing `requestNext` → `requestAuthoredHint(runId, rung)`; the reply is shown only when `rung` matches (already enforced by the parser); `nextRung === null` → `markComplete` and the line "Every hint for this spell is revealed." (Requirement 10.3–10.6). While pending, the pending rung shows a spec-1 `Skeleton` line and the button is disabled.
- 401 (`ApiRequestError.status === 401`) on either request → `phase: 'signed_out'` with a sign-in link back to this page (Requirement 10.7).

### `SubmissionsTab.svelte` and `submission-rows.ts`

```ts
interface SubmissionsTabProps {
  slug: string;
  filterSupported: boolean;            // true once R28 ships; a build-time constant in the shell
  refreshKey: string | undefined;      // the last finished run id; a change marks the list stale
  load(options: { problem: string; before?: string; signal: AbortSignal }): Promise<SubmissionHistoryPage>;
}
// submissions/client.ts (additive)
export function loadSubmissionHistory(cursor?: string, options?: RequestOptions & { problem?: string }): Promise<SubmissionHistoryPage>;
// workspace/submission-rows.ts
export interface SubmissionRow { id: string; modeLabel: 'Run' | 'Submit'; verdictLabel: string; verdictKind: VerdictKind; counts: string | null; lang: string; when: string; whenIso: string }
export function submissionRow(item: SubmissionHistoryItem, languages: LanguageSummary[]): SubmissionRow;
```

- First selection loads page 1 (Requirement 11.1). Rows: verdict icon + words, `{mode} · {lang display name}`, `passed/total` only when both are present, and `finished_at ?? created_at` as a `<time>` (Requirement 11.2). Skeleton rows with the same grid while loading (11.3).
- Empty: the neutral pumpkin still at 72 px with `filter: brightness(0.55) saturate(0.6)` (spec-1 sleeping style) and "No submissions for this spell yet. Run your code to start a history." (11.4).
- Error: themed error with "Try again" (11.5). 401 → sign-in link (11.6). "Load older" when `nextCursor` (11.7). When `refreshKey` changed since the last load, the next time the tab is shown it reloads page 1 (11.8).
- `filterSupported === false`: the tab body is a single link "Open your full history" to `/dashboard/submissions`, with no request and no client filtering (11.9).

### `EditorColumn`, `EditorSkeleton` and editor states

- `EditorPanel` (kept) gains two callbacks: `onready()` (after Monaco mounted and the draft or starter is shown) and `onfailed(message)`. A `retryKey` prop remounts only the Monaco wrapper to repeat `loadMonaco` (Requirement 13.5). The draft saver and `createEditorSession` are outside the Monaco wrapper, so a failed load never touches the stored draft (Requirement 13.6).
- `EditorSkeleton`: same box as the editor; a 32 px strip (`--raised`), a 48 px gutter with line-number bars, and 10 line bars of varying widths, built from spec-1 `Skeleton`. It is absolutely positioned over the editor box and removed on `onready`, so Monaco's arrival does not move anything (Requirement 13.2).
- Failure box: plain-text "The editor could not load." plus the safe message, `role="alert"`, and "Try again" (Requirement 13.5, 27.4).
- Save status line below the editor box (existing text from `editor-session`), `.type-supporting` `--text-muted` (Requirement 13.7).
- Accessible description on the editor host: "Press Ctrl+M to switch Tab between indenting and moving focus." (Requirement 27.6).

### `RunPipeline.svelte` and `pipeline.ts`

`runs/reducer.ts` gains one additive field:

```ts
export type RunStage = 'queued' | 'preparing' | 'running' | 'judging';
// RunStreamState.stage: the furthest stage reached in this attempt.
// initial 'queued'; compiling → max(stage,'preparing'); test → max(stage,'running');
// ghost_hunting | bench_start → 'judging'; restarted → 'queued'; done/error keep the stage.
```

```ts
// web/src/lib/workspace/pipeline.ts
export type StepId = 'queued' | 'preparing' | 'running' | 'judging';
export type StepState = 'inactive' | 'active' | 'complete' | 'stopped';
export interface PipelineStep { id: StepId; label: string; state: StepState; srLabel: string }
export interface PipelineModel {
  steps: readonly [PipelineStep, PipelineStep, PipelineStep, PipelineStep];
  line: string | null;           // "No run yet" | "Restarted (attempt 2)" | "Reconnecting to live results…" | outcome text when stopped
  duration: string | null;       // "1.4 s" from Run_View only
}
export interface PipelineInput {
  phase: SessionPhase;
  mode: RunMode | undefined;
  stream: RunStreamState | undefined;
  view: RunView | undefined;
  sampleCount: number;
  reconnecting: boolean;
}
export function pipelineModel(i: PipelineInput): PipelineModel;
export function formatDuration(startedAt: string | undefined, finishedAt: string | undefined): string | null;
```

Rules (Requirement 14):

| Situation | Queued | Preparing | Running tests | Judging | Line |
|---|---|---|---|---|---|
| `idle`, no finished run | inactive | inactive | inactive | inactive | "No run yet" |
| `starting`, or stream with `stage = queued` | active | inactive | inactive | inactive | attempt > 1: "Restarted (attempt n)" |
| `stage = preparing` | complete | active | inactive | inactive | — |
| `stage = running` | complete | complete | active | inactive | — |
| `stage = judging` | complete | complete | complete | active | — |
| terminal `done` | complete | complete | complete | complete | — |
| terminal `error` | steps before `stage` complete | … | … | the `stage` step `stopped` | `runOutcomeLabel(terminal)` |
| `failed` before any event (POST failed) | stopped | inactive | inactive | inactive | the safe message |

- Running tests label: `Running tests (${n} of ${m})` with `n = stream.tests.length`, `m = sampleCount` for `mode === 'run'`; `Running tests (${n} done)` for Submit (open question 2). Before the first test the label is "Running tests".
- On `done`, Judging is complete even if it never became active (Requirement 14.6). A step becomes complete only because `stage` moved past it or a `done` arrived, both of which come from applied events (Requirement 14.11).
- Duration: shown only when `phase === 'finished'` and the Run_View has both `startedAt` and `finishedAt`; `(finished − started) / 1000` rounded to one decimal, `"{x.x} s"`; values below 0.1 s show "< 0.1 s"; negative or unparsable → null (Requirement 14.10).
- Reconnecting: true while the session reports a reconnect (the stream client retries after a dropped connection; the shell sets `reconnecting` from the watch's reconnect callback — a small additive hook on `RunWatch`; if the existing stream client exposes no such signal, the first task records the gap and the line is omitted). The steps keep their last state (Requirement 17.5).
- Visuals: each step is an icon + label: inactive hollow circle `--text-subtle`; active filled candle dot `--accent-candle` with a 1.6 s opacity pulse (0.55 ↔ 1) only on that dot (Requirement 14.9); complete check `--accent-moss`; stopped square stop icon `--danger`. Connectors are 24 px `--border-strong` lines. Labels `.type-supporting`; duration right-aligned in JetBrains Mono. Each step has `srLabel` ("Running tests, in progress") for screen readers.

### `ResultsTabs`, `TestResultsTab`, `result-rows.ts` and `outcome.ts`

```ts
// web/src/lib/workspace/result-rows.ts
export type RowState = 'reported' | 'running' | 'queued';
export interface ResultRow {
  ordinal: number;
  state: RowState;
  verdict: VerdictKind | null;       // 'pass' | 'fail' | 'running' | 'queued'
  label: string;                     // "Passed", "Wrong answer", "Running", "Queued"
  time: string | null;               // "12 ms"
  sample: { input: string; expected: string; got: string; stderr: string | null; truncated: boolean } | null;
}
export interface ResultRowsModel {
  kind: 'empty' | 'live' | 'previous' | 'final';
  rows: ResultRow[];
  summary: string | null;            // "3 of 3 passed" (final only)
  previousLabel: string | null;      // "Previous run"
}
export interface RowsInput {
  phase: SessionPhase; mode: RunMode | undefined;
  stream: RunStreamState | undefined; view: RunView | undefined;
  previous: RunView | undefined;
  samples: readonly { input: Json; expected: Json }[];
  signature: ProblemSignature;
}
export function resultRows(i: RowsInput): ResultRowsModel;
```

- No run and no previous → `empty` with "No run yet. Run samples or submit to see results here." (Requirement 15.1).
- New run in progress, no `test` and no terminal yet, previous exists → `previous` rows from the previous Run_View, labelled "Previous run" (15.9).
- Run in progress, mode `run` → one row per sample in ordinal order `i + 1`; ordinals with a `test` event are `reported`; the lowest unreported is `running` while `stream.status` is `compiling` or `running`; the rest `queued`. Queued sample rows show the call text from `formatSampleRow` dimmed, which is problem data, not a result (15.3). Mode `submit` → only reported rows (15.4).
- Finished → rows from the Run_View tests and `summary = "{passed} of {total} passed"` (15.8).
- Sample detail uses the existing `rowView` truncation (`OUTPUT_DISPLAY_CHARS`), plus a visible "Output truncated at 2,000 characters" note (15.5). Hidden rows carry only ordinal, verdict and time; the model never reads detail fields from a hidden test (15.6; the parser already refuses hidden rows with detail).
- Running rows show a spec-1 `Skeleton` bar in the output cell, static under reduced motion (15.7).
- Rows are 42 px, `grid-template-columns: 28px 96px minmax(0,1fr) auto`: icon, "Sample n" / "Test n", value cell, verdict tag (uppercase `.type-supporting` 11/16 letter-spacing 0.06em: PASSED, FAILED, RUNNING, QUEUED). Failed sample rows are expanded by default to show expected and got side by side (16.2); other sample rows are a `<button aria-expanded>` that toggles detail.

```ts
// web/src/lib/workspace/outcome.ts
export interface OutcomeModel {
  heading: string;                     // "Accepted", "Wrong answer", "Runtime error", "Compile error", "Time limit exceeded", ...
  icon: VerdictKind;
  passedLine: string | null;           // "3 of 3"
  failingOrdinals: number[];
  note: string | null;                 // "Hidden tests show no output." for runtime_error with hidden failures
  selectTab: 'console' | null;         // compile_error → 'console'
  runAgain: boolean;                   // time_limit, any error event
  message: string | null;              // error event message, plain text
}
export function outcomeModel(terminal: TerminalPayload, tests: readonly PublicTest[]): OutcomeModel;
```

| Terminal | Heading | runAgain | selectTab | Other |
|---|---|---|---|---|
| done `accepted` | "Accepted" (pass icon) | no | — | passedLine |
| done `wrong_answer` | "Wrong answer" | no | — | failing ordinals; failed sample rows expanded |
| done `runtime_error` | "Runtime error" | no | — | sample stderr shown; note for hidden failures |
| done `compile_error` | "Compile error" | no | console | Console shows `compile_output` under the heading "Compile error" |
| done `time_limit` | "Time limit exceeded" | yes | — | failing ordinals |
| done `memory_limit` / `output_limit` | "Memory limit exceeded" / "Output limit exceeded" | no | — | failing ordinals |
| error `retries_exhausted` | "Internal error (not a wrong answer)" | yes | — | never a wrong-answer icon |
| error `expired` / other | "Run failed" | yes | — | `message` as plain text |

"Run again" calls the same request (`mode`, `lang`) with the current editor source (Requirement 16.5, 16.7, 16.8). The outcome strip sits above the rows in the Test results tab and its heading is also announced (Requirement 27.3).

Request failures (Requirement 17), from the session snapshot `phase: 'failed'` with `error` and `errorCode`, and the `ApiRequestError` status kept in a new optional snapshot field `errorStatus` and `retryAfterSeconds` (additive to `RunSessionSnapshot`):
- network/5xx → safe message + "Try again" (resends with current source);
- 429 → "Too many runs. Try again in {s} s." and `retryAt = now + s·1000`; the gate enables after that (one `setTimeout`, cleaned up);
- 401 → sign-in link `/login?next=/problems/{slug}`;
- stream failed and the read model fetch failed → "The result could not be loaded." + "Reload result", which calls a new `session.reload(runId)` that repeats `fetchRun` only (additive method; never starts a run) (17.4).
All failure boxes are `role="alert"`. The editor and drafts are not touched (17.6).

### `EfficiencyTab.svelte` and `efficiency-view.ts`

```ts
export interface EfficiencyModel {
  kind: 'idle' | 'not_accepted' | 'no_bench' | 'measuring' | 'measured';
  text: string;                                            // the state sentence
  points: { n: number; median: string | null }[];          // pending points have median null
  fact: { looks: string; confidence: string; reference: string; ratio: string | null; matches: boolean } | null;
}
export function efficiencyModel(i: { phase: SessionPhase; stream?: RunStreamState; view?: RunView }): EfficiencyModel;
export function formatNs(ns: number): string;              // "840 µs", "12.3 ms", "1.20 s"
```

- `idle`: "Submit a passing solution to measure how it scales." (19.6). `not_accepted`: "Timing runs only after every test passes." (19.7). `no_bench` (accepted, no `bench_start`): "Correctness only. This problem has no timing check." (19.5).
- Points from `benchSizes` (pending) merged with `benchPoints` (19.1–19.2). The chart is an inline SVG polyline on log-scaled axes, `aria-hidden`, with the `<table>` as the text alternative.
- Fact: "Looks O({class})", the confidence in words from `familiar-state` text, "Reference O({reference})", ratio "{r}× the same-language baseline" when not null. When class equals reference the line reads "Matches reference complexity" (19.3–19.4). The word "optimal" never appears (source guard).

### `GhostHuntTab` and `GhostEngineCard` with `ghost-card.ts`

```ts
export type GhostCardState = 'sleeping' | 'searching' | 'found' | 'not_found';
export interface GhostCardModel { state: GhostCardState; title: 'Ghost Engine'; text: string; input: string | null; wraith: 'pale' | 'pale-float' }
export function ghostCardModel(i: { mode?: RunMode; stream?: RunStreamState; phase: SessionPhase }): GhostCardModel;
```

| State | When | Text | Art |
|---|---|---|---|
| sleeping | no Submit has hunted on this page | "Sleeping. If a submit fails, it rises with the input that broke you." | `wraith-pale` still, 56 × 75 |
| searching | `stream.stage === 'judging'` reached through `ghost_hunting` (the reducer status is `ghost_hunting`), no ghost, no terminal | "Searching for an input that breaks your code…" | spec-1 `Wraith` float (gated) |
| found | `stream.ghost !== undefined` | "Counterexample found: the smallest failing input found within the time budget." + input (plain text, 3 lines max, ellipsis) + button "Open ghost hunt" | still, one reveal reaction |
| not_found | terminal after `ghost_hunting` with no ghost | "No counterexample was found within the time budget." | still |

The reducer field `ghostHuntSeen: boolean` (set on `ghost_hunting`, cleared on `restarted`) is added with `stage`, because `status` is overwritten by `done`. The card keeps the last state until a new Submit starts hunting (a Run never changes it). Text never says "smallest possible" (Requirement 20.5). The reveal reaction is one 900 ms CSS keyframe on the card (`opacity` and `transform: translateY(6px → 0)`), keyed by the run id and played only when `reactionAllowed`; under reduced motion none (20.9).

`GhostHuntTab` shows the same status line, then the existing `GhostPanel` (shrink replay through `planPlayback`, static list under reduced motion) and `AutopsyCard`, and "Run with this input" through the existing ghost run (`requestRun({ ghost: true })`) (20.2–20.4, 20.7). A ghost payload that fails parsing never reaches the stream state (the event is rejected by `parseEventEnvelope`); the stream client reports a contract failure and the tab shows "The ghost result was malformed and is not shown." (20.8). The implementer checks in the first ghost task how `watchRun` surfaces a parse failure today and records it.

### `FamiliarRail`, `RailScene`, `RailFamiliar` and the reaction

```ts
interface FamiliarRailProps {
  still: FamiliarStill;              // familiar-still.ts
  liveText: string;                  // familiarView(...).liveText
  meter: MeterModel;
  speech: SpeechBubbleState;         // 'invite' | 'loading' | SpeechResult
  prefs: FamiliarPrefs;
  reaction: ReactionKind | null;     // decided in the shell, null when none
  ghostCard: GhostCardModel;
  guessCode: string;                 // current editor source for the kept GuessBubble worker
  guessLang: string;
  onPrefs(next: Partial<FamiliarPrefs>): void;
  onOpenGhost(): void;
}
```

Rail structure (wide, 300 px): scene box 330 px tall (`RailScene`), then the panel on `--surface` (heading "Efficiency Familiar" `.type-section`, Mute and Hide buttons, description "Judges your measured runtime, not your style.", `ComplexityMeter`, guess line, "How does it judge me?" `<details>`), then `GhostEngineCard` on `--raised` with radius 12 px.

`RailScene` renders spec-1 `SceneStage variant="rail"` with one near bat and one distant bat (spec-1 defaults), a bottom mask `linear-gradient(to top, transparent 0, #000 22%)` into `--surface` before the panel text (Requirement 21.2), and the Familiar and speech bubble as absolutely positioned overlays above the stage, not as scene layers (21.5).

```ts
// web/src/lib/familiar/familiar-still.ts
export type FamiliarStill =
  | { kind: 'neutral'; src: '/art/familiar/jack-o-lantern-orange-192.webp'; alt: '' }
  | { kind: 'mood'; mood: Mood; src: string; srcset: string };
export function familiarStill(stream: RunStreamState | undefined): FamiliarStill;
```

`familiarStill` returns the neutral body unless `stream.familiar` exists (the reducer clears it on `restarted`), then `/art/familiar/moods/familiar-{n}-{name}-256.webp` with a 512 w candidate (Requirement 22.1–22.3). It reads nothing else, so typing, timers and speech cannot change it.

`RailFamiliar`:
- Neutral state: a plain `<img>` (no GSAP, no SVG fetch), 150 × 150 at wide, 112 at standard.
- Mood state: mounts the existing `Mascot` (lazy chunk) with `mood`, `headline`, `badge`, `failed`, `effect`, `live`, `muted`, `hidden`, `reducedMotion`, `seed`. Its 300 ms crossfade gives the still change (22.2).
- Idle bob on the wrapper: `@keyframes familiar-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }`, 5 s ease-in-out infinite, `will-change: transform`, paused when `data-motion="off"` (22.4).
- Reaction (22.5): one of
  - `crack_burst` (existing GSAP, 900 ms) when the run failed and mood is 1, or the run failed without a measured mood (the neutral body gets the CSS `glower` keyframe below instead, because Mascot needs a mood);
  - `laugh_burst` (existing, 100 + 700 = 800 ms) when mood is 5;
  - `pulse`: a CSS keyframe of 1000 ms on the wrapper, `scale 1 → 1.05 → 1` plus a glow layer `opacity 0 → 0.7 → 0`, for every other result.
  - `glower` (failed, no mood): 1000 ms, `rotate 0 → −2deg → 2deg → 0` and `scale 1 → 0.97 → 1`.
- Hidden: a 32 × 32 (44 × 44 on touch) button showing the 96 px pumpkin still, `aria-label="Show the Familiar"`; the live text, meter and ghost card stay (23.8).
- Text equivalent: the existing `aria-live="polite"` line `Familiar: {mood name}. {headline}`, updated only when `familiarView` changes (22.9).

Reaction decision, spec-1 extension in `web/src/lib/familiar/seen-result.ts`:

```ts
export interface LiveResult { runId: string; live: boolean }
/** Pure. React when the result arrived live on this page and differs from the stored marker. */
export function decideLiveReaction(marker: string | null, result: LiveResult | null): SeenDecision {
  if (result === null || !result.live) return { react: false, nextMarker: marker };
  if (result.runId === marker) return { react: false, nextMarker: marker };
  return { react: true, nextMarker: result.runId };
}
export function reactionKind(i: { verdict: string | null; mood: Mood | null; errored: boolean }): ReactionKind;
```

- `live` is true only when this page's run session moved from `streaming` to a terminal for that run id. A stream that replays an already-terminal run on mount (reload) is not live (22.7). The current shell has no reload rehydration, so in practice the first live result reacts and nothing else does.
- The shell runs the decision in one `$effect` keyed by `runs.runId` and the terminal. When `react` is true it writes the marker immediately with spec-1 `localStorageMarkerStore(...).write(markerKey(userKey), runId)` (signed-out: `userKey = 'anon'`), then sets `reaction` only if `reactionAllowed(motion)` and not muted (22.6, 22.8). Under reduced motion or mute the marker is still written and the still is shown at once with the text badge.
- A ghost reveal on the card uses the same marker key with the suffix `:ghost`, so it plays once per run (20.9).

Speech bubble (Requirement 23): the existing `SpeechBubble` inside the scene box, top-left 12 px, `max-width: calc(100% - 24px)`, `--text` background and `--bg` text (bone bubble, 14.96:1), label line ("AI hint" or "Measured summary") in `.type-supporting` weight 600. States: before any finished run the fixed invitation "Run your code and I'll judge how it scales." with no label (23.4); in flight a Skeleton line (23.5); failure the fixed unavailable line (23.3). The request logic stays the shell's existing guarded effect (23.1). The bubble's box is bounded by the scene box and the controls sit in the panel below, so they cannot overlap (23.6).

Controls: Mute and Hide are `aria-pressed` toggle buttons with names "Mute the Familiar" / "Hide the Familiar"; the existing `onPrefsChange` sends only the changed field when signed in and keeps local state otherwise (23.7).

### `ComplexityMeter` and `complexity-meter.ts`

```ts
export const CLASS_ORDER = ['1', 'log n', 'n', 'n log n', 'n^2', 'n^3', '2^n'] as const; // crates/common/src/familiar/class.rs
export interface MeterModel {
  kind: 'empty' | 'measured';
  measured: { index: number; position: number; label: string; hollow: boolean } | null; // position = index / 6
  reference: { index: number; position: number; label: string } | null;
  caption: string;     // "Not measured yet" | "Looks O(n log n), reference O(n)" | "... (low confidence)"
}
export function meterModel(fact: ComplexityFact | undefined): MeterModel;
export function oNotation(cls: string): string; // 'n^2' → 'O(n²)', 'log n' → 'O(log n)'
```

- Track: 6 px, `--raised`, labelled "O(1)" left and "O(2ⁿ)" right (24.1). Measured marker: a filled circle (`--accent-candle`), hollow with "low confidence" text when confidence is low (24.4). Reference marker: a downward triangle tick (`--accent-moss`) above the track (24.2). Labels are text, shapes differ, so the meter is not colour-only.
- Fill from 0 to the measured position in `--accent-moss` → `--accent-candle` gradient, only when measured. No fact → empty track and "Not measured yet" (24.3).
- An unknown class string from the server makes the model `empty` and the caption "Not measured yet"; the parser already restricts classes, so this is defence only.
- Guess line under the meter: the kept `GuessBubble`, restyled as a line "Guess from reading your code: O(n) time". `meterModel` takes no guess input, so the guess cannot move the markers (24.5). No space value is shown anywhere (24.6).

### Verdict icons (spec-1 extension)

`web/src/lib/grimoire/VerdictIcon.svelte` beside spec-1 `CandleStatusIcon.svelte`, same 20 × 20 inline-SVG style, `role="img"` with an `aria-label`, or `aria-hidden` when the label is visible text next to it:

| Kind | Shape | Token |
|---|---|---|
| pass | check | `--success` |
| fail | cross | `--danger` |
| running | filled dot inside ring | `--accent-candle` |
| queued | hollow ring | `--text-subtle` |
| ghost | small wraith silhouette path | `--text-muted` |
| stopped | square | `--danger` |

`verdictIcon(kind): { label }` is pure and tested. If spec-1 has moved `CandleStatusIcon` to `lib/shared/`, `VerdictIcon` sits next to it there; the task follows the file's actual location on `main`.

### Spec-1 integration and the ordering gate

| Spec-1 module (task) | Used by | Extension here |
|---|---|---|
| `design/page-type.css` (T01) | every text style, `.focus-candle` on every interactive element | none |
| `motion/motion-core.ts` `loopsRunning`, `reactionAllowed` (T15) | rail scene, art band fog, bob, wraith, pipeline pulse, reactions | `motion/loop-budget.ts` (pure, workspace) |
| `motion/motion.svelte.ts` `createMotion` (T16) | `RailScene`, `ArtBand`, `RailFamiliar`, `GhostEngineCard`, `RunPipeline` | none |
| `scene/layers.ts` `SCENE_LAYERS` (T17) | read by the two new variants | none |
| `scene/SceneStage.svelte` (T18–T22) | rail scene, art band | variants `rail`, `foot`; props `still`, `fogDrift` |
| bats (T21) | rail scene | none |
| `Wraith.svelte` (T23) | Ghost Engine card | none |
| `Skeleton.svelte` (T25) | every placeholder | none |
| `familiar/seen-result.ts` (T26–T27) | reactions | `decideLiveReaction`, `reactionKind` |
| `CandleStatusIcon.svelte`, `statusIcon()` (T53) | style reference only | `VerdictIcon.svelte`, `verdictIcon()` |
| contrast table (T69) | colour pairs | rows in "Contrast tokens" below |
| source guard (T67), CSS motion guard (T68) | checks | include workspace paths and rules |

`SceneStage` extension:

```ts
interface SceneStageProps {
  variant: 'hero' | 'band' | 'rail' | 'foot';
  nearBats?: readonly ('a' | 'b' | 'c')[];
  distantBats?: number;
  /** Render the reduced-motion still composition with every animation off, regardless of media query. */
  still?: boolean;
  /** With `still`, keep only the fog-far and fog-mid drift running (gated by motion). */
  fogDrift?: boolean;
  /** Horizontal crop anchor for `rail`, as a percentage of stage width. Default set in the visual-tune task. */
  anchorX?: number;
}
```

- `rail`: the stage covers a portrait box by height (`height: 100%; aspect-ratio: 16/9; width: auto`), `top: 0`, `left: calc(var(--anchor-x) * -1%)`. At 300 × 330 the stage is 587 × 330. The anchor is chosen so the moon, graves and fog are in view behind the Familiar (Requirement 21.1); the starting value is `anchorX = 0` (moon top-left at about 43–202 px), and the visual-tune task adjusts it against the mockup (see open question N1 on mirroring). Layers outside the box are still loaded lazily; they are cheap because `sizes` uses the stage width (`587px`).
- `foot`: renders only `sky`, `graves`, `fog-mid` and `fog-near` (graves and fog, Requirement 9.1), cover by width (420 × 236 stage in a 420 × 150 band), anchored `bottom: 0` so the graves and fog fill the band. With `still fogDrift`, only the two fog layers animate.

Ordering gate (Requirement 1): the first task is HUMAN. Before spec-1 T01 and T15–T27 are on `main` and this branch is rebased, only tasks that import no spec-1 module may start:

- may start: `pipeline.ts` (+ reducer `stage`, `ghostHuntSeen`), `result-rows.ts`, `outcome.ts`, `spell-view.ts`, `run-gate.ts`, `viewport.ts`, `announce.ts`, `efficiency-view.ts`, `ghost-card.ts`, `submission-rows.ts`, `complexity-meter.ts`, `familiar-still.ts`, the hints and submissions client extensions, the session snapshot additions, the mood-still derivatives, and the R28 server change after Brighton's yes. These need `fast-check`; if spec-1 T11 is not merged, the first pure task adds `fast-check` itself (same version range as spec 1) and records it, which spec 1 then reuses without conflict.
- must wait: every component that uses `Skeleton`, `SceneStage`, `createMotion`, `page-type.css`, `seen-result.ts` or the icon set, the guard extensions and the contrast rows.

## Data Models

### Web additions (all additive)

```ts
// runs/reducer.ts
export interface RunStreamState { /* existing fields */ readonly stage: RunStage; readonly ghostHuntSeen: boolean }

// workspace/run-session.ts
export interface RunSessionSnapshot { /* existing */ readonly errorStatus?: number; readonly retryAfterSeconds?: number; readonly reconnecting?: boolean }
export interface RunSession { /* existing */ reload(runId: string): boolean } // repeats fetchRun only

// api/hints.ts
export interface AuthoredHint { rung: number; text: string; nextRung: number | null }
export interface RevealedHints { ladder: { rung: number; text: string }[]; nextRung: number | null }

// submissions/client.ts
loadSubmissionHistory(cursor?: string, options?: RequestOptions & { problem?: string })
```

`nextRung` parsing: `next_rung` absent or `null` → `null`; integer 1–10 → value; anything else → `ContractError`. `loadRevealedHints` parses `ladder` (array, ≤ 10 entries, each `{rung 1–10, body ≤ 4000 bytes}`) and `next_rung`; `ai` and `quota` are ignored (AI hints are out of scope, Requirement 29.2).

### Shell state

```ts
let runs = $state<RunSessionSnapshot>({ phase: 'idle' });
let previous = $state.raw<RunView | undefined>(undefined);
let problemTab = $state<'spell' | 'hints' | 'submissions'>('spell');
let resultsTab = $state<'tests' | 'console' | 'efficiency' | 'ghost'>('tests');
let editorState = $state<'loading' | 'ready' | 'failed'>('loading');
let editorRetryKey = $state(0);
let retryAt = $state<number | null>(null);
let hintsPhase = $state<'locked' | 'loading' | 'ready' | 'signed_out' | 'error'>('locked');
let ladder = $state<LadderState>(initialLadder(4));
let hintsComplete = $state(false);
let reaction = $state<ReactionKind | null>(null);
// kept: prefs, speech, consoleOpen logic (now: Console tab badge and auto-select on compile_error)
```

Local storage holds the drafts (existing), the reaction marker (spec 1) and nothing else. Panel sizes and filters are not persisted (deferred).

### Server (Requirement 28, conditional)

`crates/server/src/submissions/handler.rs` `HistoryQuery` gains `problem: Option<String>`. Validation uses the catalogue's existing slug rule (lowercase ASCII letters, digits and single hyphens, 1–64 bytes; the implementer reuses the existing slug validator rather than writing a new regex) → otherwise 400 `invalid_request` "problem must be a catalogue slug.". `read_submission_history(pool, owner, limit, before, problem)` adds `AND ($n::text IS NULL OR s.problem_slug = $n)` after the existing `s.user_id = $1` predicate, so ownership is applied first and the cursor order (`created_at desc, id desc`) is unchanged (28.1–28.4). The "only limit and before" rejection message becomes "Use only limit, before and problem query parameters, each at most once." — the existing test that asserts the old text is updated in the same task with `// test-change: DSH-1` (or the history requirement ID used in that test), because the requirement changed. A request without `problem` produces the same SQL result as today.

### Assets

| Asset | Path | Pixels | Format | Status | Used by |
|---|---|---|---|---|---|
| Scene layers (sky, moon, fog ×3, trees, graves, smoke) | `web/static/art/scene/01…07-*.webp` | as in `ANIMATION-NOTES.md` (e.g. sky 1920 × 1080, graves 1920 × 791, fog-near 1920 × 522) | WebP | Existing | `rail` (all), `foot` (sky, graves, fog-mid, fog-near) |
| Bat frames and distant bat | `web/static/art/scene/06a…06d-*.svg` | vector | SVG | Existing | rail scene |
| Neutral pumpkin | `web/static/art/familiar/jack-o-lantern-orange-192.webp` (96 also exists) | 192 × 192 | WebP | Existing | rail neutral, art band, hidden button, sleeping empty state |
| Mood stills, full | `web/static/art/familiar/moods/familiar-{1-furious,2-angry,3-uneasy,4-pleased,5-laughing}.webp` | 1024 × 1024, 146–163 KB | WebP | Existing (too heavy for a 150 px figure) | source for derivatives |
| Mood stills, derivatives | `.../moods/familiar-{n}-{name}-256.webp`, `-512.webp` | 256 × 256, 512 × 512 | WebP | **Missing**: resize-only from the approved stills (allowed by the 15 Nov official-art rule) | `RailFamiliar`, and the five `<image>` layers in `web/static/familiar/jack-o-lantern.svg` (repointed to `-256`) |
| Mascot artwork | `web/static/familiar/jack-o-lantern.svg` | vector wrapper | SVG | Existing; hrefs repointed to `-256` | `Mascot` |
| Wraith | `web/static/art/creatures/wraith-pale.webp` | 432 × 576, 41 KB | WebP | Existing | Ghost Engine card (rendered 56 × 75) |
| Verdict and pipeline icons | inline in `VerdictIcon.svelte` | 20 × 20 viewBox | inline SVG | Missing (new code, clean shapes) | rows, pipeline, submissions |
| Mockup "{ }" carved pumpkin | — | — | — | Not an approved asset; not used (open question 6) | — |
| Composed banner (alternative) | `web/static/art/scene/09-composed-banner-1920.webp` | 1920 × 1080 | WebP | Existing; unused by default | — |
| Video | `*.webm`, `*.mp4` | — | — | Never referenced by the workspace | — |

Every decorative `<img>`: `alt=""`, `aria-hidden="true"`, `decoding="async"`, `loading="lazy"` (the rail sky is lazy too, because the rail is not above the reading content), explicit `width`/`height` or `aspect-ratio` (Requirement 26.3–26.4). The rail and the mascot chunk load only after the existing stage-4 atmosphere gate (`monaco-ready` or the 30 s fallback), so art never delays the statement or the editor (26.5). Until then the rail shows Skeleton boxes for the scene and Familiar and the real panel text (meter, card), which needs no art.

## Motion and reduced motion

Budget (Requirement 25.1): one animated `SceneStage` (the rail) plus at most three other Decorative_Loop groups.

| Group | Where | Animation | Duration | Runs when |
|---|---|---|---|---|
| Rail scene (counts as the one scene) | `RailScene` | spec-1 keyframes and calmed durations (moon 9 s, fog 18/14/12 s, trees 12 s, smoke 9/18 s, near bat A 11 s crossing, one distant bat 18 s) | infinite | `loopsRunning` |
| Familiar idle bob | `RailFamiliar` | `translateY(0 ↔ −4px)` ease-in-out | 5 s, infinite | `loopsRunning` and not muted |
| Wraith float | `GhostEngineCard` | spec-1 `Wraith` (`translateY 0 ↔ −8px`, 8 s) | infinite | card state `searching` and `loopsRunning` |
| Art band fog | `ArtBand` (`still fogDrift`) | `fog-drift` on fog-mid and fog-near only | 14 s and 12 s | `loopsRunning` |

Non-loop motion (information, not decoration): the pipeline active-step pulse (1.6 s opacity, only while a step is active; static dot under reduced motion), Skeleton shimmer (only while loading; none under reduced motion), the Familiar reaction (one play, 800–1000 ms; crack 900, laugh 800, pulse 1000, glower 1000), the mood crossfade (300 ms, Mascot), the card reveal (900 ms, once). Shrink replay keeps its existing `planPlayback` timing.

```ts
// web/src/lib/motion/loop-budget.ts (workspace file, pure)
export interface LoopInputs { motion: MotionInputs; muted: boolean; ghostSearching: boolean; railVisible: boolean; bandVisible: boolean }
export type LoopGroup = 'rail-scene' | 'familiar-bob' | 'wraith' | 'band-fog';
export function activeLoops(i: LoopInputs): LoopGroup[]; // [] when !loopsRunning(i.motion)
export const LOOP_BUDGET = { scenes: 1, others: 3 } as const;
```

Rules: only `transform` and `opacity` animate, plus the moon `filter: brightness` (25.5); `will-change: transform` only on animated layers; no GSAP outside `familiar/mascot/timelines.ts` (25.6, source guard). Every loop root carries `data-motion={running ? 'on' : 'off'}` from spec-1 `createMotion`, and CSS pauses it with `animation-play-state: paused` when off (hidden tab, off-screen) (25.3).

Reduced motion shows: the spec-1 still scene composition in the rail (moon glow at 0.55, near bat parked mid-wing, no smoke ghost or distant bat), the band in its still composition with no fog drift, the Familiar still (mood or neutral) with the text badge from `familiarView`, no bob, no reaction, a static wraith, static pipeline dots, static skeletons, and the shrink steps as a static list (25.4, 22.8, 20.3). The `@media (prefers-reduced-motion: reduce)` rules apply before JavaScript runs.

## Contrast tokens (rows added to the spec-1 table)

Ratios from `docs/palette.md`; the spec-1 contrast helper test (T69) gets these rows.

| Use | Foreground / background | Ratio | Rule |
|---|---|---|---|
| Pipeline labels, inactive | `--text-subtle` on `--surface` | 5.23 | ≥ 4.5 |
| Pipeline active label | `--accent-candle` on `--surface` | computed by the contrast test (7.18 on `--raised` per spec 1) | ≥ 4.5 |
| Pipeline complete check | `--accent-moss` on `--surface` | 5.71 on `--raised`, higher on `--surface` | ≥ 3 (indicator) |
| Stop icon | `--danger` on `--surface` | 5.41 | ≥ 3 |
| Verdict tag PASSED | `--success` on `--success-bg` | from palette; the task computes and asserts ≥ 4.5 | ≥ 4.5 |
| Verdict tag FAILED | `--danger` on `--danger-bg` | computed, ≥ 4.5 | ≥ 4.5 |
| Verdict tags RUNNING / QUEUED | `--accent-candle` / `--text-muted` on `--raised` | 7.18 / 6.66 | ≥ 4.5 |
| Rail speech bubble | `--bg` on `--text` | 14.96 | ≥ 4.5 |
| Ghost Engine card text | `--text-muted` on `--raised` | 6.66 | ≥ 4.5 |
| Meter markers and track | `--accent-candle`, `--accent-moss` on `--surface`; track `--raised` with `--accent-moss-muted` outline | ≥ 3 | ≥ 3 |
| Primary button | `--bg` on `--accent-candle` | 8.63 | ≥ 4.5 |
| Focus ring | `--focus` on `--bg` / `--surface` / `--raised` | ≥ 7 | ≥ 3 |

If a computed pair fails (for example a verdict tag on its tinted background), the tag falls back to `--raised` background with the same text token; the test decides, not the eye.

### `announce.ts`

```ts
export function announcement(i: {
  phase: SessionPhase; stage: RunStage | undefined; attempt: number;
  terminal: TerminalPayload | undefined; ghostFound: boolean; failure: string | null;
}): string;
```

One polite region (`StatusAnnouncer`) speaks: "Run started." / "Queued." / "Preparing." / "Running tests." / "Judging." / "Restarted, attempt n." / "Finished: {outcome}." / "Counterexample found." / "{failure}". The input has no test count and no animation state, so test rows and frames are never announced and identical text never repeats (Requirement 27.3). Blocking errors also render in their own `role="alert"` boxes (27.4).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Reflection on redundancy: the prework produced about 40 testable candidates. These were merged:
- 2.1, 2.2 and 15.2 are covered by the row, pipeline and still properties, which state that each model is a pure function of the snapshot and only echoes input values.
- 14.2–14.8 and 14.11 are one pipeline property (Property 2); the count label is separate because it has its own rule (Property 3).
- 15.3, 15.4, 15.6 and 15.9 are one row property (Property 5).
- 12.6–12.8 and 7.5 are one gate property (Property 9); 17.2 joins it because the 429 wait is one gate condition.
- 10.3–10.6 are one ladder property (Property 11).
- 22.1–22.3 and 2.3 (mood part) are Property 15; 24.1–24.5 and 2.3 (complexity part) are Property 17.
- 22.5–22.8 and 20.9 are one reaction property (Property 16).
- The tab keyboard model (27.1) is provided by Bits UI `Tabs` and checked with component tests, not a property, because no workspace code implements it.
- 8.2 and 10.8 (plain text) are enforced by the source guard (no `{@html}`) plus component examples; no extra property.

### Property 1: Viewport classes partition the width axis

*For any* non-negative width `w`, `viewportClass(w)` returns exactly one class, and it is `wide` iff `w ≥ 1280`, `standard` iff `1024 ≤ w < 1280`, `tablet` iff `768 ≤ w < 1024`, and `mobile` iff `w < 768`; the function is monotone (a larger width never yields a narrower class).

**Validates: Requirements 6.1, 6.2, 6.3**

### Property 2: Pipeline steps follow only applied events

*For any* sequence of valid Run_Events applied through `applyEvent` from `initialRunState`, with any session phase and mode, `pipelineModel` has at most one step `active` and at most one `stopped`; a step is `complete` only if the reducer's `stage` is past it or a `done` event was applied; after a `done`, all four steps are `complete`; after an `error`, the step equal to `stage` is `stopped` and earlier steps are `complete`; after a `restarted`, Queued is `active`, later steps are `inactive` and the line names the attempt; and `stage` never moves backward except on `restarted`.

**Validates: Requirements 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 14.11, 2.2**

### Property 3: The test-count label never invents a total

*For any* stream state with `n` test rows and any sample count `k`, while Running tests is active the label is `Running tests (n of k)` iff the mode is `run`, and `Running tests (n done)` iff the mode is `submit`; `n` always equals the number of distinct reported ordinals.

**Validates: Requirements 14.4, 2.1**

### Property 4: Run duration comes only from the read model

*For any* pair of optional ISO timestamps, `formatDuration` returns null when either is absent, unparsable, or `finishedAt < startedAt`, and otherwise returns a string whose number equals `(finishedAt − startedAt)` in seconds rounded to one decimal (or "< 0.1 s" below 100 ms); the pipeline shows a duration only when the session phase is `finished`.

**Validates: Requirements 14.10, 2.1**

### Property 5: Result rows show reported results, honest placeholders and no hidden detail

*For any* sample list of length `k`, any set of reported test events (sample or hidden), any mode, and any previous run: in Run mode while in progress there are exactly `k` rows in ordinal order, every reported ordinal carries its event's verdict and time, at most one row is `running` and it is the lowest unreported ordinal while the status is `compiling` or `running`, and all other unreported rows are `queued`; in Submit mode while in progress the rows are exactly the reported ordinals; no row built from a hidden test has a `sample` detail; and until the new run's first `test` or terminal event, a previous finished run's rows are shown with the "Previous run" label.

**Validates: Requirements 15.2, 15.3, 15.4, 15.6, 15.9, 2.1**

### Property 6: Outcomes name the real failure and never call an infrastructure error a wrong answer

*For any* terminal payload and list of public tests, `outcomeModel` returns the heading listed for that verdict or error code; `failingOrdinals` equals the ordinals of tests whose verdict is not `pass`, in ascending order; an `error` with code `retries_exhausted` never yields the heading "Wrong answer" or the fail icon of a wrong answer; `selectTab` is `console` iff the verdict is `compile_error`; and `runAgain` is true iff the verdict is `time_limit` or the terminal is an `error`.

**Validates: Requirements 16.1, 16.3, 16.4, 16.5, 16.6, 16.7, 16.8**

### Property 7: Statement de-duplication removes only the duplicated sections

*For any* list of statement blocks and flags `hasConstraints`, `hasSamples`, `dedupeStatement` returns the input with every Constraints section removed iff `hasConstraints` and every Examples section removed iff `hasSamples` (a section being its heading plus the blocks up to the next heading of the same or higher level); every other block is kept in its original order; and with both flags false the output equals the input.

**Validates: Requirements 8.4, 8.5, 8.6**

### Property 8: Sample rows quote the problem's own values

*For any* signature with parameters `p1…pk` and any sample whose input supplies a JSON value for each parameter, `formatSampleRow` produces a call that starts with `functionName(`, contains `JSON.stringify` of each argument in parameter order separated by `, `, and an expected string equal to `JSON.stringify(expected)`; it contains no other value.

**Validates: Requirements 8.3, 2.1**

### Property 9: Run and Submit are enabled only when every gate passes

*For any* gate input, `runGate(...).enabled` is true iff a language is offered, the editor is ready, no run is in progress, `sourceBytes ≤ maxSourceBytes`, and `retryAt` is null or `now ≥ retryAt`; when disabled, `reason` is the text of the first failing condition in the documented order, and the size reason contains both byte counts.

**Validates: Requirements 7.5, 12.6, 12.7, 12.8, 17.2**

### Property 10: Offered languages are the ordered intersection

*For any* Languages_API list and any `enabledLanguages` list, `offeredLanguages` returns exactly the API entries whose id is in `enabledLanguages`, in API order, each once.

**Validates: Requirements 12.2**

### Property 11: The hint ladder reveals only the rungs the server returned

*For any* sequence of next-hint requests, replies (matching or not) and failures, applied through `requestNext`, `receiveRung`, `failRung`, `hydrate` and `markComplete`, the revealed list holds only rungs that a reply for the same requested rung delivered, in ascending rung order, each once; a failure never removes an earlier revealed rung; at most one rung is pending; and after `markComplete` no further rung is requested.

**Validates: Requirements 10.3, 10.4, 10.5, 10.6**

### Property 12: Submission rows report only the item's fields

*For any* parsed submission history item, `submissionRow` has the mode label for its `mode`, the verdict label for its `verdict` (or the lifecycle status when there is no verdict), a counts string iff both `passed` and `total` are present (and then equal to `"{passed}/{total}"`), and a time equal to `finished_at ?? created_at`.

**Validates: Requirements 11.2, 2.1**

### Property 13: The efficiency view states only measured facts

*For any* stream state and session phase, `efficiencyModel` lists one point per announced bench size with a median iff a matching `bench_point` arrived; it has a `fact` iff a `complexity` event arrived, and then `looks` and `reference` are the O-notation of the event's `class` and `reference`; `matches` is true iff they are equal; and no produced string contains the word "optimal".

**Validates: Requirements 19.1, 19.2, 19.3, 19.4, 2.3**

### Property 14: The Ghost Engine card moves only on ghost events

*For any* sequence of valid Run_Events in Submit mode, `ghostCardModel` is `sleeping` before any `ghost_hunting`, `searching` after `ghost_hunting` and before a `ghost` or terminal, `found` iff a `ghost` event was applied (and its `input` is the ghost's input text), and `not_found` iff a terminal arrived after `ghost_hunting` without a `ghost`; for Run mode it never leaves its previous state; and no text contains "smallest possible".

**Validates: Requirements 20.1, 20.2, 20.4, 20.5, 20.6**

### Property 15: The Familiar still changes only on measured mood events

*For any* sequence of valid Run_Events, `familiarStill` returns the neutral body if no `familiar` event was applied since the start or the last `restarted`, and otherwise the mood still of the latest `familiar` event's `mood`; inputs other than the stream (editor text, speech, time) are not parameters of the function.

**Validates: Requirements 22.1, 22.2, 22.3, 2.3**

### Property 16: One reaction per live result, none for replays

*For any* sequence of results `(runId, live)` starting from any stored marker, applying `decideLiveReaction` and writing `nextMarker` after each step yields a reaction exactly for the live results whose run id differs from the marker stored before that step; a non-live result never reacts and never changes the marker; the same run id never reacts twice in a row; and combined with `reactionAllowed`, no reaction is played when reduced motion is on, while the marker is still written.

**Validates: Requirements 22.5, 22.6, 22.7, 22.8, 20.9**

### Property 17: The complexity meter marks only measured and reference classes

*For any* optional complexity fact with classes from the class order, `meterModel` is `empty` with "Not measured yet" iff the fact is absent; otherwise the measured position is `CLASS_ORDER.indexOf(class) / 6`, the reference position is `CLASS_ORDER.indexOf(reference) / 6`, the measured marker is hollow iff confidence is `low`, and both labels are the O-notation of their classes.

**Validates: Requirements 24.1, 24.2, 24.3, 24.4, 24.5, 2.3**

### Property 18: Decorative loops stay within the budget and stop under reduced motion

*For any* loop inputs, `activeLoops` returns at most one scene group and at most three other groups, includes `wraith` only while the ghost search is active, includes `familiar-bob` only when not muted, and returns the empty list whenever `loopsRunning(motion)` is false (reduced motion, hidden document or off-screen).

**Validates: Requirements 25.1, 25.3, 25.4, 22.4**

### Property 19: Announcements change only with run state

*For any* two session snapshots that agree on phase, stage, attempt, terminal outcome, ghost-found and failure text, `announcement` returns the same string, whatever their test rows, bench points or shrink steps; and the text names the outcome of a terminal snapshot.

**Validates: Requirements 27.3**

### Property 20: Malformed run data never reaches the view

*For any* event envelope or hint or submissions body that violates its contract (wrong type, out-of-range number, hidden test with a detail field, rung mismatch, oversized text), the parser throws `ContractError`, and the view model receives no partial value from it.

**Validates: Requirements 2.7, 20.8**

### Property 21: The problem filter accepts only slugs and only the owner's rows

Rust, and only if Brighton approves Requirement 28.


*For any* string, the submissions query parser accepts it as `problem` iff it is a valid catalogue slug, and otherwise returns 400 `invalid_request`; *for any* set of submissions owned by two users across several slugs (pg_ test with generated data), a filtered request returns exactly the caller's rows for that slug in `created_at desc, id desc` order.

**Validates: Requirements 28.1, 28.2, 28.4**

## Error Handling

| Situation | Behaviour | Requirement |
|---|---|---|
| Problem 404 | `WorkspaceError kind="not_found"`: neutral pumpkin still (static), "This spell is not in the Grimoire.", link "Back to the Grimoire" (`/problems`) | 7.2 |
| Problem or languages network / 5xx / `ContractError` | `WorkspaceError`: plain-text safe message or fixed line, "Try again" re-issues both requests (`loadProblem`, `loadLanguages`) | 7.3 |
| No enabled language | Editor column empty state; Run and Submit disabled with the reason | 7.5 |
| Monaco load fails | Error box in the editor box, `role="alert"`, "Try again" bumps `editorRetryKey`; drafts untouched | 13.5, 13.6 |
| `POST /api/runs` network or 5xx | Safe message, "Try again" with current source | 17.1 |
| `POST /api/runs` 429 | Wait text from `retryAfterSeconds` (missing → 30 s fallback, stated as "about 30 s"), gate re-enables after it | 17.2 |
| `POST /api/runs` 401 | Sign-in link back to the page | 17.3 |
| Stream drops, reconnecting | Pipeline keeps state; "Reconnecting to live results…" | 17.5 |
| Stream failed and read model failed | "The result could not be loaded." + "Reload result" (`session.reload`) | 17.4 |
| `error` event | Outcome strip per `outcomeModel`; pipeline step stopped; "Run again" | 14.7, 16.7, 16.8 |
| Hint request fails | Fixed line "This hint could not be loaded. Try again." with retry; earlier rungs kept | 10.5 |
| Hints 401 | Sign-in link | 10.7 |
| Submissions fail / 401 | Themed error + "Try again" / sign-in link | 11.5, 11.6 |
| Speech fails | Fixed unavailable line from `api/familiar.ts` | 23.3 |
| Prefs save fails | Local choice kept (existing) | 23.7 |
| Scene or art image fails | That layer hidden by `SceneStage`; placeholder `#0d1214` stays; controls usable | 9.6, 21.4 |
| Mood still fails | Mascot's existing fallback; the text badge stays | 22.2 |
| `localStorage` throws | Spec-1 store returns null and ignores writes; at most the reaction repeats on the next live result of the same id, which cannot happen within one page | 22.6 |
| Ghost payload malformed | Malformed-ghost line; no ghost values | 20.8 |
| Unknown complexity class | Meter empty, "Not measured yet" | 24.3 |

No server text is rendered as HTML anywhere; only `ApiRequestError.message` (the server's safe message) or fixed lines are shown.

## Testing Strategy

### Tools and conventions

- Vitest with happy-dom and `@testing-library/svelte` (existing). `fast-check` for TypeScript properties (spec-1 T11, or the first task here if that has not merged). Each property test runs `numRuns: 100` or more and carries the tag comment `// Feature: workspace-v3, Property {n}: {property text}`. One test per property.
- Rust (R28 only): `proptest` (already used by `counterspell-server`) for the slug-parser half of Property 21; `pg_` ignored tests for the database half.
- Playwright and `@axe-core/playwright` (existing dev dependencies) for E2E and accessibility, in a new `web/e2e/workspace.spec.js`; the existing `web/e2e/a11y.spec.js` gains workspace states.
- Fixtures: recorded Run_Event sequences (accepted, wrong answer, runtime error, compile error, time limit, internal error `retries_exhausted`, restarted, ghost found, ghost not found) live in `web/src/lib/workspace/__fixtures__/run-events.ts` and are imported only by tests. They are labelled fixtures; the source guard checks no production file imports them (Requirement 2.5, 30.2).
- Test integrity: removing the drawer tests of the old tablet layout, or moving `layout-mode` tests to `viewport.test.ts`, is a requirement change; each such edit carries `// test-change: <ID>` naming the `docs/requirements.md` ID whose behaviour changed (IDE-5 for keyboard/drawer navigation, IDE-3 for results display) and explains why in the task summary.

### Pure functions (unit + property)

| Module | Property | Example and edge tests |
|---|---|---|
| `viewport.ts` | 1 | 767/768, 1023/1024, 1279/1280 |
| `runs/reducer.ts` (`stage`, `ghostHuntSeen`) | used by 2, 14 | existing tests kept; restarted resets; done keeps stage |
| `pipeline.ts` | 2, 3, 4 | idle "No run yet"; each fixture's final steps; reconnect line; POST failure |
| `result-rows.ts` | 5 | empty text; truncation note at 2,001 chars; previous-run label |
| `outcome.ts` | 6 | one example per verdict row of the table |
| `spell-view.ts` | 7, 8 | "## Constraints" and "### Examples" casing; empty samples keep statement Examples; no-examples line |
| `run-gate.ts` | 9, 10 | exact reason strings; size at the limit allowed |
| `hint-ladder.ts` (+ `hydrate`, `markComplete`) | 11 | existing tests kept |
| `submission-rows.ts` | 12 | missing `finished_at` |
| `efficiency-view.ts` | 13 | `formatNs` boundaries (999 ns, 1 µs, 1 ms, 1 s); three empty-state texts |
| `ghost-card.ts` | 14 | Run mode leaves state unchanged |
| `familiar-still.ts` | 15 | srcset string |
| `seen-result.ts` (`decideLiveReaction`, `reactionKind`) | 16 | kind per verdict/mood |
| `complexity-meter.ts` | 17 | `oNotation('n^2') === 'O(n²)'`; unknown class |
| `motion/loop-budget.ts` | 18 | searching adds wraith |
| `announce.ts` | 19 | each phase's text |
| parsers (`runs/types.ts`, `api/hints.ts`, `submissions/types.ts`) | 20 | `next_rung` absent/null/7/"x"; GET hints body |

### Component tests (vitest + testing-library)

- `ProblemWorkspace`: skeleton boxes while pending; 404 state and link; error and "Try again" calls both loaders again; slug change aborts (existing test kept).
- `WorkspaceToolbar`: breadcrumb link; only offered languages; `aria-keyshortcuts`; disabled with reason (each gate reason); Ctrl+Enter and Ctrl+Shift+Enter start the right mode and are ignored while disabled.
- `SpellTab`: one Constraints heading; sample rows text; signature; a statement containing `<img src=x onerror=…>` renders as text (no element created).
- `ArtBand`: disabled button description; click selects Hints and requests rung 1; image error keeps the button.
- `HintsTab`: locked state makes no request; GET once per finished run; pending skeleton; failure line keeps earlier rungs; complete line; 401 link.
- `SubmissionsTab`: request includes `problem=`; skeleton rows; empty state; error retry; "Load older"; refresh after a run on next display; fallback link when `filterSupported` is false.
- `EditorColumn`: skeleton until `onready`; failure box with retry; draft unchanged after failure (spy on storage); save status text.
- `RunPipeline` and `TestResultsTab`, `ResultsTabs`: each fixture sequence asserts steps, rows, outcome strip, Console auto-select on compile error and badge count; reconnect line; "Reload result" calls `reload` and never `start`.
- `EfficiencyTab`, `GhostHuntTab`, `GhostEngineCard`: fixture sequences for bench, ghost found and not found; "Run with this input" posts a ghost run.
- `FamiliarRail` and `RailFamiliar`: neutral still before any mood; mood still after a `familiar` event; restarted returns to neutral; one reaction for a live terminal; none after re-rendering the same run; none when muted or under reduced motion (mocked `matchMedia`); hidden indicator; Mute/Hide send only the changed field; speech states (invitation, skeleton, AI label, measured summary label, unavailable line).
- `ComplexityMeter`: empty text; hollow marker on low confidence; guess line present and markers unchanged when the guess changes.
- Tabs (Bits UI): Arrow, Home and End move selection in both tab lists; one tab stop per list; `aria-controls` points to the panel.
- Reduced motion: with `prefers-reduced-motion: reduce` mocked, every loop root has `data-motion="off"`, no reaction class is added and the pipeline dot has no pulse class; with `document.hidden` true or the IntersectionObserver reporting off-screen, `data-motion="off"` (spec-1 controller behaviour, asserted on workspace roots).

### Guards and static checks

- Spec-1 source guard (T67) extended to `web/src/lib/{workspace,editor,familiar,ghost}` and `web/src/routes/problems/[slug]`: no `{@html`; no `<video`, `.webm`, `.mp4`; no `gsap` import outside `familiar/mascot/timelines.ts`; no `font-wordmark` outside the shell; no raw hex colours other than `#0d1214` and `rgb(190 208 245)` (and `crypt-theme.ts`); no mockup strings (`calm_gaps`, `The Calm Gaps`, `Two passes in`, `1.4 s`, `Running tests (2 of 3)`, `O(1) space`, `optimal`) outside test files; no import of `__fixtures__` from production files; no `AnimatedJacko` or `AnimatedArt` import in the workspace (Requirements 2.5, 3.1, 4.1, 22.10, 25.6, 26.2).
- Spec-1 CSS motion guard (T68) extended: workspace keyframes touch only `transform`, `opacity` (and the scene's moon `filter`, bat `visibility`); bob ≤ 4 px and 5 s; band fog only on two layers; `will-change` only on animated selectors; reaction keyframes 800–1200 ms; every animated selector has a `prefers-reduced-motion` override or sits under `[data-motion]` (Requirement 25.5).
- Contrast rows above added to the spec-1 contrast test (Requirement 4.2).
- Mascot burst durations: a test asserts `CRACK_DURATION_MS` and `RING_DELAY + RING_DURATION_MS` are within 800–1200 ms (Requirement 22.5).
- Asset test: the ten mood derivatives exist with the stated pixel sizes (read the WebP header), and `jack-o-lantern.svg` points at the `-256` files.

### Rust tests (R28 only)

- Unit: `HistoryQuery` accepts `problem`; invalid slug → 400 with the plain message; proptest over arbitrary strings (Property 21, parser half).
- `pg_submissions_history.rs`: two users, three slugs, more than one page; filtered results are owner-only, slug-only, newest first, cursor paging works; no `problem` returns the same body as before.
- Gates: `cargo fmt --all -- --check`, `CARGO_BUILD_JOBS=4 cargo clippy --workspace --all-targets --all-features --locked -- -D warnings`, `cargo test --workspace --all-features --locked`, plus the `pg_` tests on the local throwaway Postgres.

### E2E, accessibility and the final visual check

- `web/e2e/workspace.spec.js` (local dev stack, signed in as the demo account): page loads with skeletons then content; statement readable before Monaco (assert text visible while the Monaco request is delayed by route interception); Run on a sample problem streams rows and the pipeline (real judge on the dev stack); keyboard path Toolbar → pane → editor (Ctrl+M) → pipeline → results tabs → rail; no horizontal scroll at 390, 1024 and 1440 (`scrollWidth ≤ innerWidth`); no page scroll at 1440 × 900; mobile run bar visible at 390; `emulateMedia({ reducedMotion: 'reduce' })` leaves no running CSS animations under `.scene`, `.familiar-bob` or `.wraith` (`document.getAnimations()`).
- `web/e2e/a11y.spec.js`: axe on the workspace in loading, ready, running, finished (wrong answer) and error states at 1440 and 390.
- Final task (Opus model): screenshots at 1440 × 900, 1024 × 768 and 390 × 844, plus a reduced-motion capture at 1440 × 900, saved under `docs/design-refs/workspace-v3/evidence/`, compared with `refs/workspace-v3.png`. `.kiro/specs/workspace-v3/final-evidence.md` lists every intentional difference: real data in every cell; no "O(1) space" line; Geist titles; neutral difficulty chip (not green Easy); orange pumpkin still in the art band (not the carved "{ }" face); rail crop and moon position as tuned; speech invitation text before a run; "Running tests (n done)" on Submit; duration shown only after finish.

### Gates per task

Web tasks: `cd web && npm run check && npm run build && npm run test`. Playwright tasks: also `npx playwright test e2e/workspace.spec.js` (and the a11y file). Rust tasks: the Rust gate above. Before a full gate, `df -h .` and `du -sh target` per the disk rules.

## Suggested task breakdown (for `tasks.md`, not the task list itself)

Each slice is one TDD task for claude-haiku-5.5: one failing test, the minimum code, refactor, gate. The app builds and the workspace works after each slice. Sizes: S ≈ under 150 changed lines, M ≈ 150–350.

**Wave 0 — gate.** H01 HUMAN: spec-1 T01 and T15–T27 merged into `main` with Brighton's yes; rebase this branch. H02 HUMAN: answer the open questions (or accept defaults), including R28 approval.

**Wave A — pure models, may start before spec 1 merges.**
1. Add `fast-check` if absent (S). 2. Reducer `stage` + `ghostHuntSeen` (S). 3. `viewport.ts` + Property 1 (S). 4. `pipeline.ts` steps + Property 2 (M). 5. Count label and `formatDuration` + Properties 3–4 (S). 6. `result-rows.ts` + Property 5 (M). 7. `outcome.ts` + Property 6 (S). 8. `spell-view.ts` de-dupe + Property 7 (S). 9. `formatSampleRow` + Property 8 (S). 10. `run-gate.ts` + Properties 9–10 (S). 11. Hints client `nextRung`, `loadRevealedHints`, ladder `hydrate`/`markComplete` + Property 11 (M). 12. Submissions client `problem` option + `submission-rows.ts` + Property 12 (S). 13. `efficiency-view.ts` + Property 13 (S). 14. `ghost-card.ts` + Property 14 (S). 15. `familiar-still.ts` + Property 15 (S). 16. `complexity-meter.ts` + Property 17 (S). 17. `announce.ts` + Property 19 (S). 18. Session snapshot `errorStatus`, `retryAfterSeconds`, `reconnecting`, `reload()` (M). 19. Parser contract property (Property 20) (S). 20. Mood-still derivatives (resize only) + SVG repoint + asset test (S). 21. Fixture event sequences file (S).
22. (Conditional, after yes) R28 server filter: parser + proptest (S), SQL + `pg_` tests (M).

**Wave B — after the gate: extensions of spec-1 modules.**
23. `SceneStage` `foot` variant + `still`/`fogDrift` (M). 24. `SceneStage` `rail` variant + `anchorX` (M). 25. `decideLiveReaction`, `reactionKind` + Property 16 (S). 26. `loop-budget.ts` + Property 18 (S). 27. `VerdictIcon` (S). 28. Guard and contrast extensions (M).

**Wave C — components, each mounted into the existing shell as soon as it exists.**
29. `WorkspaceSkeleton`, `WorkspaceError`, 404 in `ProblemWorkspace` (M). 30. Shell grid and CSS breakpoints with the old panels inside; remove drawers (M, risky). 31. `WorkspaceToolbar` + gate wiring + `aria-keyshortcuts` (M). 32. `ProblemPane` tabs + `SpellTab` (M). 33. `ArtBand` (S). 34. `HintsTab` + shell ladder flow (M). 35. `SubmissionsTab` (M). 36. `EditorSkeleton`, editor ready/failed/retry (M). 37. `RunPipeline` (M). 38. `ResultsTabs` + `TestResultsTab` + outcome strip (M). 39. Request failure states and "Reload result" (M). 40. `EfficiencyTab` (S). 41. `GhostHuntTab` + `GhostEngineCard` (M). 42. `FamiliarRail` + `RailScene` + `RailFamiliar` stills and bob (M). 43. Reaction wiring in the shell (S). 44. Speech bubble states and controls in the rail (S). 45. `ComplexityMeter` + guess line (S). 46. `MobileRunBar` and tablet/mobile CSS (M). 47. Retire `layout-mode.svelte.ts`, `reduced-motion.svelte.ts`, `ProblemPanel`, `HintPanel`, `TestPanel`, `Familiar.svelte` imports (tests moved, not deleted) (M).

**Wave D — verification.** 48. Reduced-motion and loop-pausing component pass (S). 49. Playwright workspace spec (M). 50. Axe states (S). 51. Full gates (S). 52. Final visual check (Opus) and `final-evidence.md` (M). 53. HUMAN: Brighton reviews; commit, push and merge only after his yes.

### Risky or too big

- **Shell re-composition (slices 30 and 47).** `WorkspaceShell.svelte` is 639 lines with intertwined effects. Moving markup while keeping the effects is the riskiest change. Mitigation: replace markup in one slice with the old panels inside the new grid, then swap panels one at a time; never move an effect and its markup in the same slice. Haiku should not attempt 30 and 47 together.
- **Drawer and layout tests.** Existing tests for the tablet drawers and `layout-mode` encode the old layout. Changing them needs a `test-change:` marker; the guard hook may still block. If it does, log in `docs/kiro-log/workspace-v3-blockers.md` and leave the old file in place until Brighton decides.
- **Reconnect signal (slice 18).** `watchRun` may not expose a "reconnecting" callback. If it does not, the line in Requirement 17.5 needs a small additive hook in `runs/stream.ts`; if that is more than an S slice, record it and ship without the line.
- **Malformed ghost surfacing (slice 41).** How `watchRun` reports a single malformed event (fail the whole stream, or skip) decides how 20.8 is shown. Check first; do not change stream semantics without recording it.
- **Rail crop (slice 24).** The mockup's moon position cannot be reproduced exactly from `SCENE_LAYERS` geometry at a 300 px portrait crop without mirroring or a very large stage. The crop is tuned visually; mirroring needs Brighton's answer (N1).
- **Mood-still weight.** The current Mascot SVG loads all five 1024 px stills (about 780 KB). Slice 20 fixes this; skipping it would hurt slow connections.
- **Time.** About 50 slices in two and a half days, after spec 1. Waves A and C are parallel in content but must run one at a time (one agent, one build tree). If time runs short, cut in this order: Efficiency chart (keep the table), card reveal reaction, art band fog drift, tablet layout polish, Submissions tab (fallback link instead). Never cut: real pipeline and rows, outcome states, editor skeleton and failure, Familiar stills and one reaction, reduced motion.

## Open questions for Brighton

Carried from `requirements.md`, with the defaults this design uses:

1. Spec-1 timing — default: wait for T01, T15–T27 on `main`; Wave A starts now.
2. "n of m" on Submit — default: no contract change; "Running tests (n done)".
3. Elapsed time — default: no live clock; duration from `started_at`/`finished_at` after finish.
4. Placeholder rows — default: Run only.
5. Submissions filter — default: approve the additive `?problem=` (R28); otherwise the history link.
6. Art band pumpkin — default: approved `jack-o-lantern-orange` still over the `foot` crop; composed banner as the alternative.
7. Statement duplicates — default: structured fields replace the statement's Constraints and Examples sections.
8. First-run reaction — default: `decideLiveReaction` added to `seen-result.ts`.
9. Guess line — default: kept, labelled, never moves the meter; no space line.
10. Run/Submit while Monaco failed — default: disabled; draft kept.
11. Rail on tablet — default: full rail content below the editor, scene 180 px.
12. Loop budget — default: rail scene animates; art band still plus fog.
13. Hint rungs — default: 4; `next_rung: null` ends the ladder.

New design-level questions:

- **N1. Rail scene crop and mirroring.** The mockup shows the moon at the top right of the rail. With the scene layers unmirrored, a 300 px portrait crop puts the moon top-left. *Default:* no mirroring; the moon sits top-left and the speech bubble sits over the open sky on the right; the anchor is tuned in the visual task and listed as an intentional difference. Alternative: mirror the rail stage horizontally (`scaleX(-1)`), which is a compose operation on approved art.
- **N2. Mood-still derivatives.** *Default:* create 256 and 512 px WebP resizes of the five approved stills and repoint `web/static/familiar/jack-o-lantern.svg` to the 256 files. No repainting. Say no if the SVG wrapper must stay byte-identical; then the rail loads the 1024 px files.
- **N3. Tabs implementation.** *Default:* Bits UI `Tabs` for both tab lists (WAI-ARIA pattern built in), tested by component tests rather than a custom keyboard model.
- **N4. Retiring old components.** *Default:* `ProblemPanel`, `HintPanel`, `TestPanel`, `Familiar.svelte`, `layout-mode.svelte.ts` and `reduced-motion.svelte.ts` are retired in slice 47 once nothing imports them, with their tests moved to the replacements under `test-change:` markers. Say if any should stay for another surface.
- **N5. Reaction for a failed run without a measured mood.** The Mascot needs a mood to play the crack-and-burst. *Default:* a 1000 ms CSS "glower" on the neutral still. Alternative: no reaction when no mood was measured.
- **N6. 429 without `Retry-After`.** *Default:* treat as 30 s and say "about 30 s".
- **N7. Signed-out reaction marker.** *Default:* the marker key uses `anon` when signed out, so a signed-out visitor still gets one reaction per live result.
- **N8. `fast-check` ownership.** *Default:* if spec-1 T11 has not merged when Wave A starts, the first Wave A task adds `fast-check` with the same version range and a THIRD-PARTY-NOTICES line if dev tools are listed there.
