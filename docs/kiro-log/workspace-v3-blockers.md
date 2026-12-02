# workspace-v3 blockers and human decisions

## H01 spec-1 ordering gate (2 Dec 2026)
Spec-1 modules T01, T15-T27 (page-type.css, motion core and createMotion, SCENE_LAYERS, SceneStage, bats, Wraith, Skeleton, seen-result) are in this branch through a merge of `dashboard-grimoire-v3`. Brighton (t291u): start now, resolve at PR time. Spec-1 T53, T67-T69 are not confirmed present; tasks that need them are blocked until they are.

## H02 Approved defaults (Brighton, 2 Dec 2026)
Brighton approved every open-question default and design default on 2 Dec 2026 (t286u). Recorded defaults:
- Requirement 28 (`problem` filter on `GET /api/submissions`): approved. T26-T27 may proceed.
- Rail crop mirroring (design N1): approved.
- 256 and 512 px mood derivatives and SVG repoint (design N2, T25): approved.
- Loud fallback for failed runs without a measured mood (N5): approved.
- `fast-check` as a dev dependency (N8, T01): approved, already present in `web/package.json`.

## Run note (2 Dec 2026, t291u speed rule)
- Tasks H01, H02, T01 to T16 were written and committed with their example and property tests. No test, type check, lint, build or Playwright run was done, per the speed rule. The full gate (`npm --prefix web run check && build && test`) and the Rust gate are still to run in a later session.
- T13 has no commit of its own: its offered-language examples and Property 10 were committed with T12 (both live in `run-gate.ts`). T13 is ticked in a tasks-only commit.
- H01 and H02 share one commit (`workspace-v3 H01: ...`), not one each.
- T10 and T11 each had a follow-up correction commit. T04 and T10 had test expectations I wrote wrong and fixed before ticking. The corrections are in the same spec.
- T14: `AuthoredHint.nextRung` is set only when the reply carries `next_rung`. The existing `toEqual` assertion on `requestAuthoredHint` is unchanged, so no `test-change` marker was needed.
- Not started in this run: T17 onward (efficiency, ghost card, familiar, announce, session, stream, contract, mood-still derivatives, Rust `problem` filter, verdict icons, contrast rows), the spec-1 dependent tasks, and the final tasks.

## Run note (2 Dec 2026, T17 to T34 session)
- Speed rule applied: no test, type check, lint, build or Playwright run for T17 to T34. Each task was written with its own tests, ticked and committed. The full web and Rust gates are still to run, and failures get fixed then.
- SKIPPED T28 (verdict icons): needs spec-1 `CandleStatusIcon.svelte` beside it. `web/src/lib/grimoire/` does not exist on this branch. Unblock after the next merge of `dashboard-grimoire-v3`. Task stays unticked.
- SKIPPED T29 (contrast rows): extends spec-1 T69, and `web/src/lib/design/contrast.test.ts` is not on this branch (only `page-type.css` and its test exist). Unblock after the spec-1 merge. Task stays unticked.
- T22 and T23 share `workspace/run-session.ts`, so they landed in one commit (`74e31317`). T32 and T33 share `SceneStage.svelte`, so they landed in one commit (`44f04a9e`).
- T26 and T27: the SQL slug filter lives in `submissions/query.rs`, so it is in the T26 commit. The `pg_` tests are in a new file `crates/server/tests/pg_submissions_problem_filter.rs`, because `tests/pg_submissions_history.rs` belongs to another spec. `check_slug` in `catalogue/read.rs` now calls a shared `is_catalogue_slug` helper (pub(crate)), so the handler reuses the existing slug rule without a new regex.
- T26 requirement text changed: the rejection now reads "Use only limit, before and problem query parameters, each at most once." No existing test asserted the old text, so no `test-change` marker was needed.
- T34: the existing 404 assertion changed from "That problem does not exist." to "This spell is not in the Grimoire." with `// test-change: PRB-3`, because the spec sets the not-found wording.
- T23: `EventSourceLike` has no open callback, so "reconnected" means the first valid event after a retry. A malformed event still stops the watch through `onFailure`, unchanged.
- T25: 256 and 512 px derivatives were resized with PIL from the approved 1024 px mood files. No art was generated or repainted.
- T17: the confidence wording is a local copy, because `familiar/familiar-state.ts` does not export `CONFIDENCE_TEXT`.
- Still to do for the full gate: `npm --prefix web run check && build && test`, the Rust gate, the `pg_submissions_problem_filter` tests, and T28/T29 once the spec-1 modules are on this branch.
