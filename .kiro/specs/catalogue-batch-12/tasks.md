# Implementation Plan: Catalogue Batch 12

## Overview

Author 10 original advanced-graph packs (four easy, four medium, two hard) covering shortest paths, spanning structures, union-find and state-expanded routing. Work is authoring and validation only. Public parts (`problem.md`, `meta.toml` samples, `hints.toml`, starters) go in `packs/`. Hidden tests, generator seeds that reveal hidden cases, references and ghost solutions go in the private repo `counterspell-packs-private`, and the importer reads both. Work on the current branch only. No new branches, no deploys.

Requirement references used below (numbered in the order they appear in `requirements.md`):

- R1: Author 10 original packs, four easy, four medium, two hard.
- R2: Complete Python, JavaScript, Java and C++ starters, references and bounded graph parsers.
- R3: Cover unreachable nodes, equal weights, parallel edges and large costs.
- R4: Original statements, hints, tests, generators and ghosts.
- R5: Do not publish the batch if any review, sandbox or approval gate fails.

Design targets for ghosts (from `design.md`): stale priority entries, overflow, wrong union rank, path compression mistakes, and a locally cheapest edge treated as globally optimal. Negative-edge methods appear only when constraints and teaching goals justify them.

TDD rule for every pack: write the failing check first (validator, reference-versus-tests or ghost-must-fail run), see it fail for the expected reason, then add the content that makes it pass.

## Tasks

- [x] 1. B12-01 Draft and originality-check 10 advanced graph packs
  - [x] 1.1 Choose the 10 problem concepts and the easy/medium/hard split
    - Four easy, four medium, two hard. Map each pack to one design topic: union-find, Dijkstra-style search, spanning structure or state-expanded routing.
    - Allow a negative-edge technique only where constraints and the teaching goal justify it, and record that reason in the pack's `meta.toml`.
    - _Requirements: R1_
  - [x] 1.2 Write original `problem.md` and `meta.toml` (with samples) for each pack under `packs/`
    - Statements are original, with bounded constraints stated explicitly.
    - Run the originality check against known public problem texts and record the result per pack.
    - _Requirements: R1, R4_

- [x] 2. B12-02 Complete four-language assets and hints
  - [x] 2.1 Add Python, JavaScript, Java and C++ starter code and bounded graph parsers per pack
    - Parsers enforce node, edge and weight bounds before use.
    - Public starters only in `packs/`. Reference solutions go in the private repo under the catalogue layout (`reference/`).
    - _Requirements: R2_
  - [x] 2.2 Write the hint ladder (`hints.toml`) for each pack
    - Hints must not reveal a full solution.
    - _Requirements: R4_
  - [x] 2.3 Write generators and authored ghost explanations per pack
    - Generators respect each pack's input schema.
    - Ghost solutions go in the private repo (`incorrect/`, `known_ghosts.toml`). Explanations cover the design ghost targets.
    - _Requirements: R2, R4_

- [x] 3. B12-03 Complete unreachable, tie and overflow tests
  - [x] 3.1 Write hidden tests for unreachable nodes and disconnected graphs
    - Write the test first and confirm each wrong ghost fails it.
    - Hidden tests live in the private repo only.
    - _Requirements: R3, R4_
  - [x] 3.2 Write hidden tests for equal weights, ties and parallel edges
    - _Requirements: R3, R4_
  - [x] 3.3 Write hidden tests for large costs that overflow 32-bit totals
    - Expected values must be hand-derived literals, and the ghost that overflows must fail.
    - _Requirements: R3, R4_

- [ ] 4. B12-04 Run static validation, review and sandbox gates
  - [x] 4.1 Run static pack validation on all 10 packs
    - Reference passes its own tests, generators respect the schema on at least 200 samples, hints present.
    - Log every failure with pack name and cause. Fix the content, never weaken a check.
    - _Requirements: R1, R2, R4, R5_
  - [x] 4.2 Run the pack review checklist on each pack
    - Cover originality, statement clarity, difficulty split and ghost quality.
    - Closed 5 Dec 2026: manual read passed for all 10 packs. The two `ebb-road` findings are resolved: difficulty relabelled medium by Brighton's decision (RV-difficulty-1), and the `-1` sentinel clash fixed with a separate no-road sentinel (RV-correctness-3). Details in `docs/kiro-log/catalogue-batch-12-blockers.md`.
    - _Requirements: R1, R4, R5_
  - [x] 4.3 Run the sandbox gate in all four languages
    - Reference passes and each ghost fails on the rootless sandbox daemon only. Never run pack code on the host.
    - If the daemon lacks cgroup delegation, write the blocker to `docs/kiro-log/catalogue-batch-12-blockers.md` and leave this task open.
    - _Requirements: R2, R3, R5_
  - [x] 4.4 Record the gate results and any open failures
    - Any failed gate keeps the whole batch unpublished.
    - _Requirements: R5_

- [x] 5. B12-05 Approve, import, publish and verify the complete batch
  - [x] 5.1 Import the batch from the public and private repos with the limited importer role
    - Only after B12-04 passes and Brighton has approved the packs.
    - _Requirements: R5_
  - [x] 5.2 Publish the batch and verify all 10 packs are visible with correct difficulty
    - Verify against the local stack. No deploy.
    - _Requirements: R1, R5_

## Notes

- Existing statuses are preserved. B12-05 is marked complete while B12-04 is still in progress. If the B12-04 gates have not all passed, reconcile this before relying on the publish, because R5 forbids publishing on a failed gate.
- Sub-tasks under B12-04 are shown unchecked because the source file records only the parent as in progress.
- The design has no Correctness Properties section, so there are no property-test tasks.
- Hidden tests, references and ghosts are never added to the public repo.
- 5 Dec 2026, Brighton's decision (t307u): `ebb-road` is relabelled medium. The batch split is now 4 easy, 5 medium and 1 hard, which supersedes the original four/four/two split in R1, task 1.1 and the overview above.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1", "2.2"] },
    { "id": 3, "tasks": ["2.3"] },
    { "id": 4, "tasks": ["3.1"] },
    { "id": 5, "tasks": ["3.2"] },
    { "id": 6, "tasks": ["3.3"] },
    { "id": 7, "tasks": ["4.1"] },
    { "id": 8, "tasks": ["4.2"] },
    { "id": 9, "tasks": ["4.3"] },
    { "id": 10, "tasks": ["4.4"] },
    { "id": 11, "tasks": ["5.1"] },
    { "id": 12, "tasks": ["5.2"] }
  ]
}
```
