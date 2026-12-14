# Brief: spec `workspace-v3` (problem workspace `/problems/[slug]`)

Owner: Brighton Dube. Written 2 Dec 2026. Target: implemented by **5 Dec 2026 00:00 SAST** (after spec 1).
Kiro writes `requirements.md`, `design.md` and `tasks.md` in `.kiro/specs/workspace-v3/`. Where this brief
conflicts with a reference, **this brief wins**.

## Goal
Rebuild the problem workspace to the approved v3 look (`refs/workspace-v3.png`): three columns (problem pane with
Spell / Hints / Submissions tabs and constraints listed once; Monaco editor with the run pipeline and results tabs;
the **Familiar rail** with its moonlit scene, complexity meter and Ghost Engine card), the costume visible
(art on its own stage, text on solid surfaces), **real data and real run states only**.

## Depends on spec 1 (`dashboard-grimoire-v3`) - reuse, do not duplicate
Spec 1 (branch `dashboard-grimoire-v3`, not merged yet) defines the shared modules this spec must depend on:
the motion module (loop gating: reduced motion, tab hidden, off-screen; loop cap), the scene component built from
`web/static/art/scene/`, the type scale and focus classes, the skeleton primitive, the Familiar reaction decision
and marker store, status/candle icons and contrast tokens. Read its spec (read-only) at
`/mnt/c/Users/Brighton/Downloads/Personal Projects/Counterspell/.kiro/specs/dashboard-grimoire-v3/`
(`requirements.md`, `design.md`, `tasks.md`). Reference those modules by their spec-1 names and task IDs; if this
spec needs something spec 1 does not provide, add it as an extension task here, not a parallel copy. Make the
first task a HUMAN/ordering gate: spec-1 shared-module tasks must be merged into `main` (with Brighton's yes)
before this spec's dependent tasks start, and this branch is rebased on that.

## References (this folder)
- `refs/workspace-v3.png`: approved workspace mockup (1440x900). Its sample code, tests, timings, Familiar speech
  and complexity guesses are illustrative only.
- `refs/refinement-review-2026-12-01.md`: items 1-3 (contrast, type, motion), 9 (space allocation), 10 (execution
  feedback and exceptional states), 11 (responsive), 12 (shared components).
- `refs/v3-design-notes-2026-12-01.md`: v3 rationale. Timer-driven Familiar reactions and Creepster titles are superseded.
- `web/static/art/scene/ANIMATION-NOTES.md`: scene layer placement and keyframes (the Familiar rail scene and the
  problem-pane art band use these layers).
- History only, do not edit: `.kiro/specs/ide-workspace/`, `.kiro/specs/workspace-performance-costume/`,
  `.kiro/specs/run-lifecycle/`, `.kiro/specs/efficiency-familiar/`, `.kiro/specs/hints/`.

## Fixed decisions
1. Fonts: Creepster on the COUNTERSPELL logo only; Geist for headings (600) and UI; JetBrains Mono for code and
   numbers; spec-1 type scale (problem statement body 15/24).
2. **Monaco is lazy-loaded** behind a themed skeleton with the editor's final shape (gutter, lines, toolbar) so
   nothing shifts; the page is usable (statement readable) before Monaco arrives; a load failure shows a themed
   error with retry and never loses the user's code.
3. Every async component (problem, editor, run results, hints, submissions, Familiar, Ghost Engine) has a loading
   placeholder, plus empty and error states.
4. **Real run states only:** the pipeline (Queued, Preparing, Running tests (n of m), Judging) and per-test rows
   reflect the real run events (SSE / persisted `run_events`); never simulated progress, invented counts, phases,
   timings or complexity results. States to cover: idle/no run yet, queued, running, accepted, wrong answer
   (expected vs actual visible), runtime error (message and relevant trace), compile error, timeout (explicit, retry),
   network failure (retry, editor contents kept), Ghost Engine searching and counterexample found.
5. **Familiar:** gentle idle loop (about 5 s, at most 4 px) plus **one** reaction (800-1200 ms) per real run result,
   driven by the real verdict / efficiency mood; no timers. Use the spec-1 reaction module and the existing
   Familiar art and component (`web/src/lib/familiar/`, `web/static/art/familiar/`). Mute / Hide controls as in the mockup.
6. Contrast/a11y (WCAG AA, focus ring 2 px candle amber, keyboard access to tabs, run/submit shortcuts and results,
   live regions announcing run state changes but not animation frames), motion budget with reduced motion
   (spec-1 motion module), responsive basics (>= 1280 full three columns; 1024-1279 compact Familiar rail;
   768-1023 rail collapses under the editor; < 768 a simple stacked layout with the run bar reachable).
7. Scene assets from `web/static/art/scene/` (+ ANIMATION-NOTES.md) and existing art (`web/static/art/`), lazy
   loaded with reserved boxes. **No video files.** Clean shapes as SVG. GSAP stays limited to the landing page and
   the Familiar. Keep the IDE calm: decorative loops live in the Familiar rail and art band only, never behind code.

## Deferred until after 5 Dec (list in requirements as out of scope)
Draggable dividers, the full mobile tabbed workspace, persisted filters, the animations toggle.

## Engineering and process
- SvelteKit static, Svelte 5 runes, Bits UI, Tailwind 4, Monaco; Steel Night tokens; Impeccable skill;
  strict TDD (`.kiro/steering/tdd-and-quality.md`). Tasks sized for **claude-haiku-5.5**, app green after each
  task, exact files and check commands per task, final Opus visual check at 1440x900, 1024 and 390 wide plus
  reduced motion, written to `.kiro/specs/workspace-v3/final-evidence.md`.
- Branch `workspace-v3` (worktree). **Commit, push, merge and deploy happen only after Brighton says yes**;
  this overrides the end-of-spec steps in `.kiro/steering/spec-lifecycle.md` until he approves.
  Never `git add -A`. Never read `~/.config/counterspell/vault-pass`.
