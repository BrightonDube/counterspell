# catalogue-quality-overhaul: blockers and open questions

Written 6 Dec 2026, answers recorded 7 Dec 2026. Brighton answers here (or in chat and an agent copies it here).

## Answered by Brighton on 7 Dec 2026 (also in `.kiro/steering/brighton-decisions.md`)

| ID | Answer |
|---|---|
| Q1 | Branch: `fix/catalogue-quality-overhaul` in the public repo (from `main` at `1069b356`) and in `counterspell-packs-private` (from `origin/main` at `6ca2875`). Both created 7 Dec. The guard allows exactly this name through `scripts/kiro-hooks/branch-allow.txt`. The worktrees `counterspell-wt-chess-bot-v3` and `counterspell-wt-workspace-v3` were removed after a verified backup (`~/counterspell-backups/worktree-cleanup-2026-12-07/`). `dashboard-grimoire-v3` does not exist locally or on `origin`. The `deploy-ops` worktree was not named and stays. |
| Git | Standing yes: commit per task (by path), push at the end, open PRs in both repos, and **the agent merges** once CI is green and the review gates pass. |
| Q2 | Agents never write approval records (the `dangerous-shell` and `pack-publish-guard` hooks stay). Brighton runs `scripts/pack-approve-batch.sh`; the agent says when a batch is ready and gives the command. |
| Q3 | Sandbox runs approved, on the local rootless daemon, per batch. Not on the VPS. |
| Production | No production import by agents. Brighton imports when everything is right. Work continues after the submission period. |
| Q4 | Replacing wrong hidden cases and references with hand-derived values, retiring the old values and bumping `pack_version`: approved. |
| Q5 | Near-duplicates: Brighton asked what "recommend only" means. Explained in chat. Until he chooses: write a short note per pair, change no behaviour. |
| Q6 | A new version cleans up the language and does not change behaviour. Where the current behaviour is already wrong, the **same slug** gets a corrected new `pack_version` that replaces the wrong one. No new slugs. |
| Q7 | Answered 7 Dec: the four warning checks (`STM-08` themed jargon, `STM-09` text length, `MET-12` accumulator overflow, `DUP-01` duplicate contract) stay out of CI. Brighton left it to the agent's judgement. |
| Q9 | Answered 7 Dec: yes, earlier solves are kept when a wrong pack is replaced by a corrected version of the same slug. |
| Q8 (model) | Sonnet is fine for this spec. |
| Tone | Rewrite `alloc-rite`, `bst-ward` and `ebb-road` first and show Brighton before the rest. |

## Still open

| ID | Question | Blocks |
|---|---|---|
| (none) | Tone and Track were answered on 7 Dec 2026 at 22:11 SAST; see below. | |

## Answered by Brighton on 7 Dec 2026, 22:11 SAST (t321u, also in `.kiro/steering/brighton-decisions.md`)

| ID | Answer |
|---|---|
| Tone (T21b) | Keep the voice in `tone-samples.md`. Story limited to 1 or 2 sentences, then the exact job, with every rule written down. |
| Examples | Classic traps stay out of public examples. Public examples show the written rules; the Notes state the edge rules explicitly. |
| Track | Add `graphs` only if at least 3 graph packs exist and tracks are data-driven. Result: added. 24 packs carry the `graphs` concept, all in `matrices`; tracks are data-driven (`packs/catalogue.toml`, no hard-coded track slug in `web/src`). The entry and the moves happen in T45 and in each pack's batch, because a move changes the pack hash. |
| Git | Standing yes to push, open and merge pull requests in both repositories once CI and review gates pass. Approval records and production import stay Brighton's. |

## Superseded questions (kept for history)

| ID | Question | Assumed if unanswered | Blocks |
|---|---|---|---|
| Q1 | The checkout is on `main`. `branch-policy.md` forbids creating a branch and fixes three branches that do not fit this work. Which branch holds the public changes, and which holds the private pack changes? | None. Nothing is committed. | Every commit, every pack edit, pull requests |
| Q2 | Editing any pack changes its content hash, so its approval no longer matches (`APR-01`). Should agents prepare a batch digest per 10 packs and wait while Brighton writes the approvals, or is there another approved route? | Agents prepare digests only and never touch the approval record. | Publishing any corrected pack |
| Q3 | Is the rootless sandbox daemon ready (cpuset and io delegated), and may agents run `--sandbox` per batch? | Sandbox steps stay `[HUMAN]`. | Oracle runs, `SBX-*` checks, T58 |

## Needed before the validator goes into CI

| ID | Question | Assumed |
|---|---|---|
| Q4 | CI runs `--deny-warnings`. Should the new warnings (`STM-08`, `STM-09`, `MET-12`, `DUP-01`) fail CI, use an allow file, or stay out of CI? | Stay out of CI. |

## Product decisions

| ID | Question | Assumed |
|---|---|---|
| Q5 | Show the subtitle in the catalogue list and cards, or on the problem page only? | Problem page only. |
| Q6 | After a behavioural change, keep earlier solved status or reset it? Use a new slug for large redesigns (old pack marked superseded)? | Keep solved status. Use a new slug only for a redesign. |
| Q7 | The `brighton-hq` notes for Counterspell are dated 14 Nov and describe a skeleton. Agents may not edit canonical notes. Write a proposal in `05-Operations/Agent-Proposals/`? | Yes, after the work is done. |

## Environment findings (not questions)

- The private checkout `~/code/counterspell-packs-private` is on `devin/c40-retired-rotated-records` and holds 5 packs. `origin/main` has all 205. The audit reads `origin/main` through `git show` after `git fetch`. The checkout was not switched or modified.
- A pre-tool hook blocks any shell command whose text names the approval record. The agent did not work around it and did not inspect approval records. The `Publication or approval status` column in the tracker therefore holds the public `status` only.
- `git status` on this checkout does not finish in under two minutes (large untracked tree on `/mnt/c`). Status was run with `-uno` in the background and used only to check for tracked changes.
- `fs_write` resolves `/tmp/...` inside the workspace, so scratch files went to `./tmp/`. That folder is not in `.gitignore`. It holds only scripts and counts and must be deleted before any commit (T66).
- Shell output from `execute_bash` often arrives empty on this mount. Long commands were run through background terminals with output redirected to files.
- The `HID-01` to `HID-04` checks that PIP-12 relies on are specified but not implemented anywhere in `crates/`. This is why hidden cases outside the schema (4 packs) and equal to samples (20 packs) were not caught.
- The model for this session is Claude Sonnet 5.5. `branch-policy.md` says Claude Haiku only. The session model was not chosen by the agent. Brighton may want to restart the run on the intended model.

## Changed by Brighton on 7 Dec 2026, 22:15 SAST (t323u): voice (supersedes the Tone row above)

| ID | Answer |
|---|---|
| Tone (T21b, revised) | Beginner-first plain language. Concrete terms (list, number, return, slot, request), short sentences, exactly what the input is, what to compute and what to return. Theme at most one short flavour line or a themed title/name, never instead of a plain description; a kept themed word is explained. No undefined jargon. Each example shows input, output and a one-line plain reason. `tone-samples.md` is rewritten in this voice before any pack edit. |
| STM-08 (revised) | Flags themed wording anywhere in the contract text, including the Task/scenario paragraph (the scenario exemption is removed). |
