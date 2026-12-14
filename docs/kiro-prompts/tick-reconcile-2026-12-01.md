# Tick reconcile 2026-12-01

You are reconciling task checkboxes in this Counterspell repo. Credit use must stay low.

## Goal

For each **currently unticked** task in `.kiro/specs/*/tasks.md`, look for evidence it is already done. Tick it **only** when there is evidence. Write a summary log. Do **not** implement anything, do **not** modify code, do **not** run the full test suite, do **not** deploy, do **not** run Ansible, do **not** touch the server, and do **not** `git add`, `git commit`, or `git push`. Leave committing to the operator.

## Tick format

Change **only** the checkbox: `- [ ]` to `- [x]`.
Keep the exact existing line text, spacing, bold markers, tags and punctuation. Do not retitle, move, or add commentary on the task line. Use lowercase `x` (existing ticks are `- [x]`).

## Never tick HUMAN

Do not tick any task whose heading or tags include `[HUMAN]`. Those require Brighton. This includes at least:

- deploy-ops: T01, T23, T24, T25, T26, T27, T28, T29, T30, T31, T32, T34
- pack-authoring-pipeline: PA20, PA28

Also leave unticked any deploy-ops final checklist item that depends on host/VPS evidence that is not already recorded.

## How to search (save credits)

- Prefer `git log --oneline --grep=...` and `rg`/`grep`. Do not read entire large files.
- Do not run `cargo test`, Playwright, or other large suites.
- Do not read `~/.config/counterspell/vault-pass` or any secret or credential file.
- The working tree has **unrelated dirty and untracked dashboard-redesign work**. Do not touch those files.

## Starting counts (2026-12-01, before this run)

TOTAL 846/924, open=78. Fully ticked specs can be skipped entirely.

Open items to examine:

### Catalogue batches — authoring often landed, publish maybe not

Commits on main (hints only; still verify packs/files):

- batch 13: `3c2266fd feat(catalogue): batch 13 — ten 1-D dynamic-programming packs (#149)`
- batch 14: `8f373966` (#150)
- batch 15: `5416212d` (#151)
- batch 16: `17a36922` (#152)
- batch 17: `7ef886ab` (#153)
- batch 18: `ce212c4f feat(catalogue): batch 18 — ten systems, caching and concurrency packs (#154)`
- batch 19: `36438f07` (#155)
- batch 20: `2a3b073f feat(catalogue): batch 20 — ten ML and data-primitive packs (#156)`
- batch 03/04 also have "publish status flip" commits (`f58e3b98`, `c2fed6c8`). Check whether later batches flipped `status = "published"` in `packs/*/meta.toml` and whether import/publish/verify on the server is documented. `packs/` currently has 209 directories.
- Do not tick Bxx-05 unless there is evidence of approve + import + publish + verify, not merely that draft packs exist in git.
- B13-01..04, B18-01..04, B20-01..04 are unticked despite feat commits; compare with batches 14/15/16/17/19 which are 4/5 (only Bxx-05 open). Tick the authoring/validation tasks if the packs and reviews exist, same bar as those already-ticked batches.
- B20-06: only tick if there is recorded verification of 200 new packs and the 80 easy / 80 medium / 40 hard four-language distribution.

### chess-profile-polish (0/10)

Hints: `baseline-2026-11-25.md` (CPX01); `6eb54c75` CPX02 (#134); `0acad3d6` CPX03/CPX04 (#135); `432fd7f7` CPX05 (#136); later `d2c0b198` / #163 restored raster skull animation. Only tick CPX05 and the completion checklist if integration/production verification, owner visual approval, and recorded evidence actually exist. If #163 or later work reopened a criterion, leave it open.

### completion-program (11 open)

Hints: `8a3c09fd` CP12 (#119) and accessibility-seo-auth-quality is 8/8; `1db04315` / `5214522f` CP16 batches 01-02. CP16-CP19 also require publish of those batch ranges — if the corresponding Bxx-05 tasks stay open for lack of publish evidence, leave the CP16-CP19 publish tasks open too unless you find independent publish/verify evidence. CP20-CP25 need direct evidence (audits, distribution, human-gated records, checkbox reconcile, final summary).

### production-audit-fixes (6 open)

Hints: PA01/PA02 already ticked; `c48f21a1 docs(audit): record live evidence for AUD-26 and AUD-27 (#157)`; ledger at `.kiro/specs/production-audit-fixes/ledger.md`. Tick PA03-PA08 only for the full task scope, not a partial ledger update.

### deploy-ops (19 open)

Most remaining are [HUMAN]. T33 is already ticked. Inspect the remaining unticked checklist lines near the end of `tasks.md` (ansible-lint, rootless daemon, first deploy/rollback, canary, backup/restore, alert routes, 29 Jan 2027 uptime checkpoint). Tick only with recorded host evidence. The 29 Jan 2027 checkpoint cannot be ticked yet.

### pack-authoring-pipeline (2 open)

Both remaining are [HUMAN] (PA20, PA28). Leave them open. Note in the log if later evidence exists but still do not tick.

Also scan `docs/kiro-log/*-done-pending-tick.md` if useful. Devin logged finished-but-unticked work there historically (deploy-ops, grimoire-packs, ide-workspace, judge-sandbox, language-drivers, problem-catalogue).

## Output

Write `docs/kiro-log/tick-reconcile-2026-12-01.md` containing:

1. Each task you ticked, with the evidence (commit hash and/or file path).
2. Each task you left open, with a short reason (especially every HUMAN item).
3. Anything uncertain.

Do not edit any file except:

- `.kiro/specs/*/tasks.md` (checkbox only)
- `docs/kiro-log/tick-reconcile-2026-12-01.md` (create)

When finished, print a short recap: ticked count, left-open count, and the path of the log.
