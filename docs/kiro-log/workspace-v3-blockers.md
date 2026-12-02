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
