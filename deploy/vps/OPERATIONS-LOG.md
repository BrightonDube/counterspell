# Operations log

Started 16 November 2026. One line per event: date (UTC), type (deploy, rollback, rotation, drill, backup, incident, decision), reference (SHA, file name or task id), and outcome. Never write a secret value, a password, a token or a full connection string here (R11.7).

| Date (UTC) | Type | Reference | Outcome |
|---|---|---|---|
| 2026-11-16 | decision | deploy-ops spec | Repository-side deploy work implemented (T02 to T18 in part). Host work is held for T23 to T29, which Brighton runs. |
| 2026-11-20 | deploy | `13cd4fdb` | Signed server and judge started on the shared host after Valkey and hint configuration fixes. Judge preflight, all 19 migrations, internal readiness and public health passed. Break Room imported 3,000 Lichess puzzles. Starter-pack approval and the production Run and Submit check remain pending. |
| 2026-11-25 | deploy | batch-01 catalogue import | Ten batch-01 packs imported `created version=1` and published via `counterspell-catalogue` on the prod rootless daemon; `/api/problems` serves 15; one ops-verify submit run accepted 27/27. |
| 2026-11-25 | deploy | `4e80d4ff` | GitHub Deploy success (run 45662486338): chess artwork and player profile polish (#132). |
| 2026-11-25 | deploy | `a7e07f2e` | GitHub Deploy success (run 45666801529): remove internal avatar storage message (#133). |
| 2026-11-25 | deploy | `6eb54c75` | GitHub Deploy success (run 45694334309): Steel Night ivory/obsidian pieces (#134). |
| 2026-11-25 | deploy | `0acad3d6` | GitHub Deploy success (run 45698364652): name-first identity and country picker (#135). |
| 2026-11-25 | deploy | `432fd7f7` | GitHub Deploy success (run 45710318253): orient boards to the player's side (#136). |
| 2026-11-25 | deploy | `0a6fb8df` | GitHub Deploy success (run 45715719675): catalogue batch 03 (#137). |
| 2026-11-25 | deploy | `7fe1bed5` | GitHub Deploy success (run 45721397088): catalogue batch 04 (#138). |
| 2026-11-26 | deploy | `02b885c4` | GitHub Deploy success (run 45726757722): catalogue batch 05 (#140). |
| 2026-11-26 | deploy | `57769ca6` | GitHub Deploy success (run 45729421943): catalogue batch 06 (#141). |
| 2026-11-26 | deploy | `f950943e` | GitHub Deploy success (run 45734457474): catalogue batch 07 (#142). |
| 2026-11-26 | deploy | `12aa3f8b` | GitHub Deploy success (run 45737092270): recursion concept for batch-07 (#144). |
| 2026-11-26 | deploy | `18e79756` | GitHub Deploy success (runs 45739984896 and 45741639385): catalogue batch 09 (#145). |
| 2026-11-26 | deploy | `f5be399b` | GitHub Deploy success (run 45744521341): catalogue batch 10 (#146). |
| 2026-11-26 | deploy | `5abcfdd0` | GitHub Deploy success (run 45749593866): catalogue batch 11 (#147). |
| 2026-11-26 | deploy | `513a0d34` | GitHub Deploy success (run 45753686850): catalogue batch 12 (#148). |
| 2026-11-26 | deploy | `3c2266fd` | GitHub Deploy success (run 45759073340): catalogue batch 13 (#149). |
| 2026-11-26 | deploy | `5416212d` | GitHub Deploy success (run 45767212389): catalogue batch 15 (#151). |
| 2026-11-26 | deploy | `17a36922` | GitHub Deploy success (run 45777223402): catalogue batch 16 (#152). |
| 2026-11-26 | deploy | `7ef886ab` | GitHub Deploy success (run 45780677159): catalogue batch 17 (#153). |
| 2026-11-26 | deploy | `ce212c4f` | GitHub Deploy success (run 45786707917): catalogue batch 18 (#154). |
| 2026-11-26 | deploy | `36438f07` | GitHub Deploy success (run 45790955798): catalogue batch 19 (#155). |
| 2026-11-26 | deploy | `2a3b073f` | GitHub Deploy success (run 45797393636): catalogue batch 20 (#156). |
| 2026-11-26 | deploy | `c48f21a1` | GitHub Deploy success (run 45802980731): AUD-26 and AUD-27 live evidence (#157). |
| 2026-11-27 | deploy | `8a8e2e56` | GitHub Deploy success (run 45931703375): Steel Night piece redesign (#158). |
| 2026-11-29 | deploy | `27ccceb5` | GitHub Deploy success (run 46213099282): chess Stockfish bot (#161). |
| 2026-11-29 | deploy | `17d7f7a1` | GitHub Deploy success (run 46215757183): mark chess-bot T9 complete (#162). |
| 2026-11-29 | deploy | `d2c0b198` | GitHub Deploy success (run 46221626685): restore raster skull animation (#163). |
| 2026-12-01 | deploy | `e41e4650` | GitHub Deploy success (run 46630916786): catalogue ticks, CPX02, spec-lifecycle steering (#167). Public health was `ok` after this release. |
| 2026-12-01 | deploy | `0acd807f` | GitHub Deploy success (run 46642164328, 12:02 UTC): dashboard-redesign T01-T14 (#168). Post-merge CI first failed on a flake in `restart.rs`, reran green, then Publish images 46640966841 and Deploy. Host `counterspell-deploy status` shows this SHA; `GET /api/health` is `200 {"status":"ok"}`. |
| 2026-12-01 | decision | T24 T25 T27 host evidence | Read-only re-verification on the shared host (alias `counterspell-vps`). Layout deviations and command output are in `verification-report.md`. T30 SHA and health recorded; T30 left open pending the T29 monitor. No ansible apply, Terraform, or rollback in this pass. |
| 2026-12-05 | deploy | `04836277` | GitHub Deploy success (run 47538419561, 15:50 UTC; CI 47536218990, Publish images 47537549292): C++ cold-compile fix and 384 MB C++ limit (#184). Health check and sprite smoke passed; rollback steps skipped. The first C++ submits after the deploy (plain and `<bits/stdc++.h>`) were Accepted on rune-toll. |
| 2026-12-05 | deploy | ebb-road v2 catalogue import | `counterspell-catalogue` on the prod rootless daemon (migrate-role URL read on the host, never printed): `import --slug ebb-road --dry-run` then `--sandbox` gave `ebb-road created version=2 hash=62ac64fbd6b1`; `publish ebb-road --version 2` pinned it (`list`: `ebb-road published 2`). Approval was Brighton's (private `6ca2875`). Prod now shows difficulty medium and the sample `ebb_toll([[0,1]], [-1], 2) -> -1`; known-correct Python and C++ submits Accepted. Temporary stage and env file removed from the host. |
