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
