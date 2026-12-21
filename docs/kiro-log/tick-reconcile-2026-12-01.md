# Tick reconcile, 2026-12-01

Scope: unticked tasks in `.kiro/specs/*/tasks.md`. Only checkboxes were changed (`- [ ]` to `- [x]`). No code, tests, deploys, Ansible runs or git commits.

Starting count: 846/924, 78 open. After this run: 862/924, 62 open. Ticked: 16.

## Ticked

### Catalogue batches 13, 18 and 20: authoring, four-language assets, tests, gates (12 ticks)

Same bar as batch 14, which already ticks B14-01..04 on the same kind of artifacts.

| Task | Evidence |
|---|---|
| B13-01, B13-02, B13-03, B13-04 | Commit `3c2266fd` (batch 13). Ten packs in `packs/` (`calm-gaps`, `candle-decode`, `climb-rite`, `coin-rite`, `ember-slate`, `ember-words`, `lit-combos`, `ring-haul`, `toll-stairs`, `ward-rows`). Each has `originality.md`, `hints.toml`, `fixtures/{python,javascript,java,cpp}/known_correct.*` and a `docs/pack-reviews/<slug>.md` review. Sandbox test file `crates/catalogue-cli/tests/sbx_batch13.rs`. |
| B18-01, B18-02, B18-03, B18-04 | Commit `ce212c4f` (batch 18). Ten packs (`alloc-rite`, `burst-rite`, `frame-rite`, `lock-order`, `lru-rite`, `miss-count`, `page-turn`, `quantum-tick`, `slice-count`, `wrap-rite`), each with the same artifact set and a review file. Sandbox test file `crates/catalogue-cli/tests/sbx_batch18.rs`. |
| B20-01, B20-02, B20-03, B20-04 | Commit `2a3b073f` (batch 20). Ten packs (`chunk-toll`, `cluster-step`, `cover-pick`, `dot-rite`, `leak-check`, `norm-rite`, `rank-gain`, `tally-frames`, `token-window`, `top-marks`), each with the same artifact set and a review file. Sandbox test file `crates/catalogue-cli/tests/sbx_batch20.rs`. |

### Completion program: CP12 (1 tick)

- Commit `8a3c09fd` (#119) implements AQ01–AQ08. `.kiro/specs/accessibility-seo-auth-quality/tasks.md` has 8 of 8 ticked.

### Chess profile polish: CPX01, CPX03, CPX04 (3 ticks)

- CPX01: `.kiro/specs/chess-profile-polish/baseline-2026-11-25.md` is a recorded baseline against production commit `a7e07f2e`.
- CPX03 and CPX04: commit `0acad3d6` (#135) changes profile code and adds tests (`web/src/lib/auth/ProfileForm.test.ts`, `web/src/routes/settings/account/page.test.ts`).

## Left open

### Human-gated or not yet evidenced

- **deploy-ops, T01, T23–T32, T34 `[HUMAN]`.** Account creation, VPS order, base hardening, DNS and OAuth consoles, secrets, off-box backup, first deploy, monitors, rollback rehearsal, drill schedule and freeze checkpoints all need Brighton or the host. Not ticked.
- **deploy-ops final checklist, lines 313–323.** Each item needs host evidence (ansible-lint on the host, rootless daemon delegation, first deploy and rollback, canary logs, backup and restore drill, alert route tests, 29 Jan 2027 uptime checkpoint). `docs/kiro-log/deploy-ops-done-pending-tick.md` says the host was unreachable over SSH, so none of these has evidence.
- **pack-authoring-pipeline, PA20 and PA28 `[HUMAN]`.** Not ticked, as instructed.
- **production-audit-fixes, PA03–PA08.** `.kiro/specs/production-audit-fixes/ledger.md` still lists AUD-26 (production run, submit, ghost and IDE paths) and AUD-27 (200-pack catalogue) as open. Commit `c48f21a1` records partial live evidence only. The tasks need the full scope.
- **Catalogue batches 03–12, 14–17, 19, task B*-05.** Each is "approve, import, publish and verify the batch". Git shows `status = "published"` in every pack `meta.toml`, and the publish-flip commits exist. No import, approval or server verification record was found. Batches 14–17 and 19 are already left open for the same reason, so these stay open too.
- **B20-06.** The catalogue now has 205 non-underscore packs: 85 easy, 80 medium and 40 hard. The 80/80/40 split applies to the 200 new packs, and no verification record of that check exists. Not ticked.
- **CP16–CP19.** These require publishing batches 01–20, and the Bxx-05 publish tasks are still open.
- **CP20–CP25.** Full public and authenticated audits, the 200-pack distribution check (CP22), human-gated records (CP23), a child-spec reconcile (CP24) and the final summary (CP25) have no direct evidence. The CP22 check is the same unverified item as B20-06.
- **chess-profile-polish, CPX02.** Commit `6eb54c75` adds pieces tests, but a later commit `8a8e2e56` (#158) redesigned the Steel Night pieces again. I could not confirm whether that reopened the CPX02 criteria, so CPX02 stays open.
- **chess-profile-polish, CPX05 and the completion checklist (lines 17–21).** Needs integration and production verification, owner visual approval and recorded evidence. None is recorded.

## Uncertain

- **Batch 13, 18 and 20 B-04 gates.** The `sbx_batch13`, `sbx_batch18` and `sbx_batch20` tests exist, but no run was recorded in `docs/kiro-log/`. The batch-14 ticks rest on the same gap, and I applied the same bar as instructed. A sandbox run on the rootless daemon would close the gap. I did not run it, because the instructions ruled out large suites.
- **Batch 13, 18 and 20 B-03 scale tests.** I checked the file list and the review files, not the test contents.
- **Pack-review summaries.** I checked that each review file exists and has a review-basis section. I did not read every verdict in full.
- **CPX03 and CPX04.** I judged these from the commit and its test files, not from a re-run of the suites.
- **`docs/kiro-log/tick-reconcile-2026-12-01.md` already existed on disk as `docs/kiro-log/2026-12-01T1154-tick-reconcile.log`.** Not created by this run, so I left it alone.
