# workspace-v3 blockers (2 Dec 2026 run)

- H01: spec-1 modules T01 and T15-T27 are present in this branch through the `dashboard-grimoire-v3` merge (Brighton t291u: start now, resolve at PR time). Recorded with that note.
- T29 (contrast rows): skipped. `web/src/lib/design/contrast.test.ts` (spec-1 T69) is not in this branch yet. Picked up after the next merge.

## 2 Dec 2026 run (speed rule: no tests run; every new test is unverified until the full gate)

Approved defaults (Brighton, 2 Dec 2026, t286u) are recorded for H02. Requirement 28 is approved, so T26 and T27 (the `problem` filter) are still open for a later session.

Ticked: T37, T38, T39, T40, T41, T44, T45, T49, T57. Each is component-level: the named component and its test exist. The shell wiring each task lists is not done (see below).

- T29: `web/src/lib/design/contrast.test.ts` (spec-1 T69) is not in this branch. Skipped.
- T35, T36: `WorkspaceShell.svelte` markup and drawer removal not done. Needs the `test-change: IDE-5` marker pass in the next session.
- T37: wire `runGate` into `WorkspaceShell.svelte` and restyle `RunControls.svelte`. The new `WorkspaceToolbar` is not mounted yet.
- T38: mount `ProblemPane` in the shell, replacing `ProblemPanel`. Used a WAI-ARIA tablist, not Bits UI `Tabs`, because the Bits UI API was not verified in this run.
- T39: wire "Reveal a hint" to the Hints tab and rung 1 in the shell.
- T40: wire `HintsTab` to `hint-ladder.ts` and `api/hints.ts` in the shell. The component is presentational.
- T41: `filterSupported` stays false until T26 and T27 land. The empty state uses a glyph, not the sleeping pumpkin art. Confirm the `/dashboard/submissions` route exists.
- T42 (partial): `EditorPanel.svelte` callbacks (`onready`, `onfailed`, `retryKey`) not added. `EditorColumn` and `EditorSkeleton` exist. Not ticked.
- T44, T45: the shell does not mount `ResultsTabs` yet. The outcome strip lives inside `TestResultsTab`. "Run again" needs the shell to resend the current source.
- T46 (partial): `ConsolePanel` restyle, count badge text, empty and truncation text not done. The SVG chart is not drawn; the points table is the only chart text. Not ticked.
- T47: not started. Needs `EditorColumn` failure states from the session snapshot and the 429 countdown.
- T48 (partial): `GhostEngineCard` exists. `GhostHuntTab` (wraps GhostPanel and AutopsyCard) and the reveal-once rule are not done. Not ticked.
- T50 (partial): `RailFamiliar` exists. The mascot mount after the atmosphere gate is not done. Not ticked.
- T51: not started. Needs one `$effect` in the shell, plus `localStorageMarkerStore`, and reaction classes.
- T52: not started. Speech bubble states and the mute and hide save logic.
- T54 (partial): `MobileRunBar` exists. Shell media queries and hiding the toolbar Run and Submit below 768 px are not done. Not ticked.
- T55, T56: not started. `layout-mode.svelte.ts`, `reduced-motion.svelte.ts`, `ProblemPanel`, `HintPanel`, `TestPanel` and `Familiar.svelte` are still imported by `WorkspaceShell.svelte`.
- T58: the spec-1 source guard (T67) and CSS motion guard (T68) test files are not in this branch. Blocked.
- T59: needs a local dev stack for Playwright. Not written in this run.
- T60, T61: skipped per the run instructions (full gate and Opus visual check).
