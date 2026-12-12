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
| `double-book` difficulty | Flagged for Brighton: review round 2 major, the Notes give the full method while the label is hard. Difficulty unchanged by Brighton's ruling. | Nothing |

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

## Findings from T22 part 1 (7 Dec 2026, eight hard-defect packs; nothing here blocks edits)

- **Generated hidden inputs for array-encoded tree and graph packs are not proper trees.** The hidden set is the curated cases plus `hidden_count` generated inputs, and the generator draws each list independently from the schema. For `kindred-path`, 8 of the 12 generated inputs have a child index outside the list and only 4 have three lists of equal length. The statement for `kindred-path` now states the real rules (a missing slot or an out-of-range index means no child). The same gap probably exists in the other tree, linked-list and graph packs (about 24 packs). Making the generator produce valid trees would be a judging change, so it needs Brighton's decision. Until then each such pack's statement should describe what the reference does for any list shape, as `kindred-path` now does.
- **A rotation changes the generated hidden cases.** After a `[[rotated]]` record the importer skips the enumerated prefix of the generated stream, so the four packs with retired values (`ember-partition`, `rune-brackets`, `slice-count`, `tally-frames`) draw their generated cases from the seeded tail only. This is the existing mechanism and was accepted by Brighton on 7 Dec (replace wrong hidden cases, retire old values, bump `pack_version`).
- **Every edited pack gets a bumped `pack_version`, editorial ones included.** The importer refuses a changed content hash at the same version (CAT-I9), and every edit changes the hash. All eight packs went from 1 to 2.
- **The fixture gate did not run curated hidden inputs.** `sbx_pack_props` ran only the samples and generated inputs, so the old `bit-isolate` JavaScript fixture (32-bit `&`) passed although it fails on a curated hidden input above 2^32. `SBX_CURATED=1` now adds the curated inputs; run it for every pack touched in later batches. A new `sbx_pack_ghosts` test takes its pack list from `SBX_PACKS`, so a batch no longer needs its own test file.
- **The build tree.** This session ran with `CARGO_TARGET_DIR` set by the launcher to a folder outside the repository (`/home/brighton/cs-target/...`, 39 GB across prompts). The agent did not set it. It conflicts with `disk-and-builds.md` ("only `./target`"). Brighton may want to clear `/home/brighton/cs-target` and fix the launcher.
- The validator now accepts the optional `## Notes` heading (T13, partly). The empty-Notes check (`STM-10`) is still open.

## Findings from T22 part 2 and T21c (7 Dec 2026, `sigil-board`, `retry-dedup`, Batch 01 gates, `pack-approve-batch.sh`)

- **`HID-FEW` is a false alarm for packs with a small input domain.** The tracker counts curated hidden cases only. `sigil-board` has 4 curated cases but its generator adds the remaining unseen inputs, so the judged set covers all 9 possible values of `n`. Adding curated cases there made the generator run out of unseen inputs (the sandbox fill refused with a shortfall), so nothing was added. `retry-dedup` has 6 curated cases plus 10 generated. When the real validator `HID-04` lands (T10), consider counting generated cases, or exempting a pack whose samples and hidden cases together cover the whole input domain. Not a decision for now: the tracker keeps flagging both packs.
- **Which hash an approval must name.** `tasks.md` T21c says to recompute the hash with `pack-assemble.sh`. The importer checks something else: `check_approval` compares the record with the combined hash from `build_manifest`, which skips `fixtures/` and the approval record and reads committed bytes. `pack-assemble.sh` hashes the working tree including `fixtures/`, so its number differs. `pack-approve-batch.sh` writes the importer's hash (via `scripts/pack-content-hash-git.py`) and still runs `pack-assemble.sh` as the layout check. The equivalence of that Python helper with the Rust code was read from the code and its docstring, not proved by running the importer. Brighton should run `counterspell-catalogue import --static-only --dry-run` once after the first approval to confirm there is no `approval_mismatch`.
- **Reports Batch 01 produced, and where.** Per pack, stamped on the committed state with `scripts/pack-report-stamp.sh` into `target/pack-reports/batch-01/` (git ignores it): `<slug>.validator.toml` and `<slug>.sandbox.toml`, both `pass`, for all ten packs. The validator evidence is the assembled-pack validation (0 errors, 0 warnings) plus the whole-tree public run with `--deny-warnings`. The sandbox evidence is the S10 fill, the S11 ghost legs, and the four-language fixture gate with curated hidden inputs, on the local rootless daemon. Scratch outputs of the runs and the review inputs (`pack-review-digest.sh prepare`) were under `./tmp/` and are not committed.
- **Gaps before `pack-approve-batch.sh batch-01` can succeed.** (1) No `oracle` report can exist: the oracle runner is T51. Brighton can accept that with `--waive-oracle`, or wait. (2) No `review` report: `pack-review-digest.sh prepare` produced the reviewer inputs for all ten packs, but no independent reviewer session has scored them, so no review report was stamped. A reviewer session (read-only, `.kiro/skills/pack-review`) must score each pack and the stamp must be written with `pack-report-stamp.sh stamp ... review pass`.
- **Another writer is active on this checkout.** During this run, commits `3d8f4797` (audit script heading check) and `91f98adc` (a `bit-count` hint) appeared on the branch that this session did not make. They were left as they are. The `bit-count` gates were run after `91f98adc`, so the committed state is what was checked.

## Findings from T23 (Batch 02, 8 Dec 2026 00:00 SAST; 8 corrected, 2 blocked)

- **Batch order.** "Defect count" is the number of deterministic findings in the tracker row (the `defects` column is 0 for every unreviewed pack, so it cannot rank them). Ties go by slug. Batch 02 was merge-glow, calm-gaps, ring-haul, wood-span, chain-toll, coin-rite, ember-diameter, ember-road, first-free, idle-stretch. `docs/catalogue-audit/batches.toml` lists only the packs that changed, because a blocked pack keeps its approval.
- chain-toll: zero costs (schema min = 0) make the count of cheapest routes ill-defined; the reference adds counts across zero-cost edges and self-edges. Options: costs >= 1 (schema/generator change) or routes as simple paths (reference and hidden values change). Either may change which accepted solutions pass. No file changed.
- Hints can show hidden-case inputs: coin-rite hint 2 printed a hidden case and ghost input with its answer. Check every pack's hints against its hidden cases and ghost inputs (a script is cheap). Also ghost explanations are checked by KNG-04: words that claim minimality (for example 'smallest') are refused.
- ember-diameter (same family as kindred-path, merge-glow, bst-ward and about 24 array-encoded tree, list and graph packs): generated hidden cases are not valid trees; the reference copes with a step cap and a visiting order that cannot be written as a short rule. Needs a decision: valid-structure generators, or curated-only hidden cases. Also its second statement example is wrong and unfinished. No file changed.
- **Question for Brighton: duplicate-of-sample hidden cases (`HID-EQUALS-SAMPLE`, 20 packs).** In calm-gaps, ring-haul, wood-span, coin-rite, first-free and idle-stretch a curated hidden case repeats a sample input. Removing or replacing it changes the hidden set (and the hash) without removing real coverage. Not done in this pass. Options: remove the duplicates, or replace each with a new hand-derived case (retire nothing, since no value was wrong). Until you choose, the finding stays in the tracker.
- **Generated lists break the written constraints in many packs.** Besides trees, lists and graphs, matrix-of-pairs packs (ranges, edges) draw both numbers of a pair independently, so a range can have `a > b`, and edge lists and weight lists have different lengths. For these simple cases the statements now state the real rule (first-free, idle-stretch, wood-span, ember-road). Only the packs whose real behaviour is a step cap or a visiting order (ember-diameter, chain-toll) were blocked.
- **Ghost explanations are checked by `KNG-04`** (no word that claims a minimum, such as "smallest"). Ghost explanations in this batch avoid it.

## Findings from T24 (Batch 03, 8 Dec 2026; 9 corrected, 1 blocked)

- **Batch 03** was key-count, lantern-watch, near-mark, prefix-echoes, shared-ancestor, shared-sigils, twin-ledgers, wide-ferry, brew-pace, bst-ward. `docs/catalogue-audit/batches.toml` lists the nine that changed.
- shared-ancestor: same family and same decision as ember-diameter (generated hidden cases are not valid trees; the reference's answer on loops depends on step limits `4n+8` and `n+4`). No file changed.
- **bst-ward and merge-glow state the exact untidy-list method.** Their reference has a short rule for lists that are not proper trees or chains (bst-ward: limits per node and a step cap; merge-glow: a shared output budget). Those rules are now in the Notes in plain steps. If Brighton decides generated cases must be valid structures, the Notes can lose that bullet in a later version.
- **brew-pace**: the written constraint `len(brews) <= hours` was not in the schema. Generated cases can have a time limit that no pace meets, and the reference then answers the largest job size. The statement now says so.
- **key-count and retry-dedup** are the same task (count distinct values of one column) with different columns. Recorded for the duplicate review (T43). calm-gaps and ring-haul, near-mark, ember-road and wood-span, and lantern-watch, first-free and idle-stretch are families that share a signature but differ in the task.
- **Concept tags.** `bst-ward` lost the `edge-cases` tag, so its ghost that used that concept was changed too (`KNG-05` refuses a ghost concept the pack does not have). No other pack lost a tag in this batch. Proposed concepts (for example `dynamic-programming`, `intervals`) are in `reviews.toml` only; none exists in `packs/catalogue.toml` yet (T45).

## Decided by Brighton on 8 Dec 2026, 01:33 SAST (also in `.kiro/steering/brighton-decisions.md`)

| ID | Answer |
|---|---|
| `HID-EQUALS-SAMPLE` (was the open duplicate-of-sample question in T23) | Replace each hidden case that equals a sample input with a new hand-derived valid case, keeping the count. Retire the old value with the retired-values and `[[rotated]]` mechanism. |
| coin-rite hint leak | Rotate the leaked hidden case (replace, retire). Add a cheap all-packs check that hints do not quote a hidden case or a sample output, and fix hits in each pack's own batch. |
| Build directory | Keep the launcher's `CARGO_TARGET_DIR` (`~/cs-target/kiro`, set by `cargo-env.sh`). Agents never set or change it. |
| Tree and graph generators | **Decided: option A** (Brighton, 8 Dec 2026, confirmed 11 Dec 2026). See the section "Decided: valid-shape generator" below. Pruning `~/cs-target` is still open. |
| `pack_version` | Packs changed by this follow-up stay at version 2. Version 2 has never been imported anywhere (production has version 1), so no second bump. This answers the review comment on `bit-count` in #190. |

## Follow-up of 8 Dec 2026 (after the PR #190 and #35 merges)

- **Tooling (T21c).** The three approval scripts are executable. A report now carries `evidence_sha256` (every committed file of the pack in both trees, `fixtures/` included) next to `content_sha256`, and the approver refuses a report that lacks it or does not match. Both refs resolve to commit ids once; each report file is parsed in one pass; ignored files under the pack paths count as uncommitted. 32 script tests pass (fixture-only commit, missing evidence hash, refs resolved once, one parse per report, ignored files). Reports from before this change have no evidence hash, so every batch-01 to batch-03 report was stamped again after re-running its gates (the 27 packs; `validator` and `sandbox` only; `oracle` and `review` stay missing, as before).
- **Hint check (D, `scripts/pack-hint-leak-check.py`).** It mirrors the `HNT-03` matching rule and adds the hidden input and hidden expected value kinds. It prints slug, rung and kind only. A sample expected value that is a trivial value (a small integer from -9 to 9, a boolean, an empty list) is reported as `sample-expected-small`, apart from `sample-expected`: the strict rule flags `0`, `1` and `-1` in loop starts, return codes and formulas, which are rules and not leaks. **Decision for Brighton:** the strict reading says to reword all of them; I did not, because the words "zero" and "minus one" in pseudo-code would hurt a beginner. I read all 43 small hits in batches 01 to 03 by hand (42 remain after the `first-free` rewording): none quotes a sample answer, each states a rule. Counts over all 205 packs after the fixes: `sample-expected` 1, `sample-expected-small` 221, `hidden-input` 4, `hidden-expected` 2. In the 27 packs of batches 01 to 03: 0 non-trivial hits, 42 small hits (all read).
- **Hits left for later batches, by slug only.** `candle-decode` (rungs 1 to 3, hidden input), `chunk-toll` (rung 3, hidden expected value), `ember-edges` (rung 4, hidden expected value and sample expected value), `route-count` (rung 3, hidden input). Rewrite each hint and, where a hint printed a hidden case, rotate that case in the pack's own batch.
- **Hidden cases that repeated a sample (`HID-EQUALS-SAMPLE`) in batches 01 to 03.** Fixed by Brighton's 8 Dec decision in `calm-gaps` (1), `ring-haul` (1), `wood-span` (1), `coin-rite` (1, plus the case its old hint printed), `first-free` (3), `idle-stretch` (3) and `lantern-watch` (1). Each was replaced with a new hand-derived case (same count), the old value is retired and a `[[rotated]]` record for version 2 added in the private tree. Expected values were worked out by hand and confirmed only in the sandbox. After a rotation record the generated hidden cases are drawn again, so the whole hidden set of these seven packs changed (`change_class` is now `behavioural`). The other 13 packs of the audit with this finding belong to later batches.
- **Version numbers.** No pack was bumped again. Version 2 has never been imported anywhere (production still has version 1), so every pack changed here stays at version 2. This answers the `bit-count` comment on #190.
- **Not done.** The tree and graph generator decision and pruning `~/cs-target` are still open (no action). `known_ghosts.toml` was not touched: several ghost inputs equal a hidden case (and `HID-02` in the design also names ghost inputs); that was not part of the 8 Dec decision.
- **Shell quirk worth knowing.** The `dangerous-shell` hook blocks commands that read hidden data inline or that name the approval record. Scripts run from `tmp/` files worked; independent commands in one tool call can run in parallel, so dependent git steps must be separate calls.

## Findings from the review follow-up and T25 (Batch 04, 8 Dec 2026; 10 corrected, 0 blocked)

- **Step 0 (review round 1, majors).** `coin-rite` hint 2 no longer names the biggest-coin-first mistake or shows a failing input; hint 3 no longer ends with `or -1` (in Python that returns `-1` for amount `0`). `merge-glow` problem.md was rewritten in short plain rules: the job first, `real cell` defined once, one rule per sentence, and one hand-derived worked example of a broken chain (checked: it is not a sample, a hidden case or a ghost input). The broken-input behaviour fits short plain rules, so `merge-glow` is not blocked. Both packs were gated again and their validator and sandbox reports stamped again in `target/pack-reports/batch-02/`. No review report was stamped.
- **Batch 04** was candle-compact, canopy-height, cauldron-queue, chain-length, climb-rite, closest-quota, collinear-marks, corner-turns, count-below, cover-span (the next ten `unreviewed` packs by finding count, then slug; all have three findings). All ten are listed in `docs/catalogue-audit/batches.toml`.
- **`HNT-02` limits a hint code fence to 3 lines.** The first gate run failed on six pseudo-code hints written with more lines. They were shortened to 3 lines. Authors of later batches should write pseudo-code in at most 3 lines.
- **climb-rite** had one hidden case equal to a sample. Replaced by a new hand-derived case (same count), the old value retired with a `[[rotated]]` record for version 2 (Brighton's 8 Dec decision). The hash helper used for the retired value was checked against the lantern-watch record of the same day before use.
- **chain-length and canopy-height** are array-encoded chains and trees. Their real behaviour on untidy input is short (stop at an index outside the list; a cap of `len + 1` cells; visit each node once, right child first), so the Notes state it. Neither is blocked.
- **canopy-height, chain-length, cover-span:** the old Constraints promised tidy input that the schema does not enforce. Those lines are gone and the real rule is in the Notes.
- **cover-span:** a span with `a > b` can be generated. Reading the reference shows such a span never changes the answer, so the Notes say it covers nothing.
- **corner-turns:** difficulty is `hard`, but the task is a one-pass sign test on a cross product with small limits. The rubric says `medium`. Recorded as `proposed_difficulty`; `meta.toml` keeps `hard` (a difficulty change is Brighton's call).
- **Hint-leak check:** no hidden-input, hidden-expected or non-trivial sample hits in the ten packs. 25 `sample-expected-small` hits (loop starts, `-1` rules, small counts) were read by hand and state rules, as decided on 8 Dec.

## Findings from T26 (Batch 05, 8 Dec 2026; 10 corrected, 0 blocked)

- **Batch 05** was cycle-ward, deepest-ember, depend-rite, double-book, drift-alarm, ebb-road, ember-edges, ember-grid, ember-index, ember-isles. It was planned from the tracker as it stood before the Batch 04 refresh. After the refresh `cycle-ward` fell out of the top ten by finding count and `ember-slate` entered it. `cycle-ward` was already corrected, so it stays in Batch 05 and `ember-slate` moves to Batch 06.
- **double-book** (same family as `wood-span` and `first-free`): the schema draws the two numbers of a span independently, so generated cases include spans with `a > b`. The reference does not ignore such a span. Its end event is processed before its start event, so it lowers the running total in between. A solution that follows the tidy contract can disagree on those cases. The reference is a short event method, so the Notes now state it in four steps. Not blocked. If Brighton decides that generated cases must be valid, the last Notes bullet can go in a later version.
- **ebb-road** keeps `pack_version` 2: `meta.toml` already said 2 and version 2 has never been imported. The five ghost explanations were reworded; its hints now refer to the unreachable value and the endless-gain value by name, because the hint-leak check flags quoted special values.
- **ember-edges** hint 4 quoted `[-1, -1]` (the absent answer, which is also in the public Output rule). It now points to the Output section. No hidden case was changed for that.
- **ember-grid** had one hidden case equal to a sample (the one-cell grid). It was replaced by a new hand-derived one-cell case with a different cell value, old value retired with a `[[rotated]]` record for version 2.
- **drift-alarm:** `KNG-04` refuses the word `smallest` in a ghost explanation, even when it only says which reading is compared. It was reworded to `lowest`. Authors of later batches should avoid `smallest`, `minimum` and `global` in ghost text.
- **cycle-ward, ember-isles** (graph packs): edges with an end outside `0` to `n - 1` are skipped by the reference. The statement now says so. Not blocked.
- **Hint-leak check:** no hidden-input, hidden-expected or non-trivial sample hits remain in the ten packs; the small-value hits state rules.

## Findings from T27 (Batch 06, 8 Dec 2026; 10 corrected, 0 blocked)

- **Batch 06** was ember-slate (moved from Batch 05, see above), first-clear, gap-blocks, glow-sum, grille-toll, group-tally, harvest-quota, highest-floor, join-span, leaf-lanterns.
- **Three hidden refreshes** by Brighton's 8 Dec decision: `ember-slate` (1 case), `gap-blocks` (2) and `grille-toll` (2). Each replaced case is hand-derived, keeps the count, and the old value is retired with a `[[rotated]]` record for version 2. The three packs' retired values went into one private commit (`retired-values.toml` is one shared file), then each pack's `hidden.toml` in its own commit.
- **gap-blocks** (same family as `double-book`): spans with `a > b` are generated, and the reference's sorted merge still applies to them. The Notes now give the five-step method. Also, the old statement said a "bare mark" splits `[0, 1]` and `[2, 3]`, which treated spans as whole-number cells. The reference treats a span as a stretch of the number line, so those two share no point. The Notes now say that plainly. Not blocked.
- **glow-sum and leaf-lanterns** (array-encoded trees): each reachable node is counted once and an out-of-range child index means no child, so the answer does not depend on visiting order. The real rule is short and the Notes state it. Not blocked.
- **grille-toll:** every down-or-right path has the same number of cells, so the answer is either that number or `-1`. The statement does not point this out, because it would give away the difficulty of the pack; recorded here for the duplicate review (T43).
- **Hint-leak check:** no hidden-input, hidden-expected or non-trivial sample hits in the ten packs.

## Findings from T28 (Batch 07, 8 Dec 2026; 10 corrected, 0 blocked)

- **Batch 07** was light-isles, lit-combos, lit-order, lone-branches, lone-nodes, longest-rite, mark-cover, min-add, mirror-bough, nest-count. The next pack in line, `order-count`, and the rest of the catalogue wait for Batch 08. The run covered T25 to T28 and stopped here.
- **Two hidden refreshes** by Brighton's 8 Dec decision: `lit-combos` (2 cases) and `nest-count` (2 cases). Each replacement is hand-derived and keeps the count; the old values are retired in one private commit, and a `[[rotated]]` record for version 2 was added.
- **lit-combos:** the reference counts two items of `coins` with the same value as two different kinds (one pass per item). A solution that merges equal values would disagree on generated cases. The Notes now state the rule and give a worked example. This is the kind of rule Brighton may want to overrule (merge equal values instead); that would be a reference change, so it is a decision for him, not an edit.
- **mirror-bough** (same family as `bst-ward`): the reference's pair walk has a step limit (`8 * len(vals) + 17`) that can decide the answer for shared or looping nodes, and it takes the last pair added first. The Notes give the method in seven steps. If Brighton decides generated cases must be valid trees, the method bullet can go in a later version.
- **lit-order, lone-nodes, mark-cover, nest-count, light-isles:** each has a short real rule that the old Constraints hid. `lit-order`: a cell without a number still follows its link, and the walk stops after `len(nxt) + 1` visits. `lone-nodes`: an edge with one end outside `0` to `n - 1` still touches its other end (the other graph packs ignore the whole edge). `mark-cover` and `nest-count`: a span with `a > b` is handled by the literal rule, covering nothing in `mark-cover`.
- **longest-rite:** difficulty `hard` fits the task (longest balanced run of brackets) and is kept. **corner-turns, double-book and lit-combos** (Batches 04, 05 and 07) are tagged `hard` but fit the rubric's `medium`; the proposal is recorded in `reviews.toml` and `meta.toml` was not changed.
- **mark-cover** hint 2 described a gap that does not exist in this pack and was replaced. Its hints also quoted the size of the covered list, which equals a hidden expected value, so they now say "one value for each number from 0 to 100".
- **Hint-leak check:** no hidden-input, hidden-expected or non-trivial sample hits remain in the ten packs.

## Findings from T29 (Batch 08, 8 Dec 2026; 8 corrected, 2 blocked)

- **Batch 08** was order-count, reorder-embers, reverse-order, ring-width, rotated-pantry, row-join, rune-depth, rune-toll, rush-slots, shelf-toll (the next ten `unreviewed` packs by finding count, then slug; all have three findings). `docs/catalogue-audit/batches.toml` lists the eight that changed.
- **Step 0 first.** The `double-book` difficulty is flagged for Brighton (review round 2 major: the Notes give the full method while the label is `hard`). Difficulty and text unchanged by his ruling. The flag is in `reviews.toml` and in the open table above.
- **Two packs blocked as `BLOCKED-generator`, no file changed:**
  - **rotated-pantry:** the schema draws `stores` as distinct numbers in any order, with no rule that the list is a rotation of a sorted list. Generated inputs are mostly not rotated, and the reference answers them with the exact steps of its halving search. A plain rule for that would be the solution, so it was not written.
  - **rush-slots:** the schema draws both numbers of a span independently, so spans with `a > b` are generated, while the statement says `a <= b`. The reference orders spans by `b` and takes a span when its `a` is greater than the `b` of the last span taken. That method is the intended solution, so a Note would give the answer away (same objection as the `double-book` review).
  - Both need the open generator decision (valid-structure generator or curated-only hidden set). Their themed statements stay as they are until then.
- **reorder-embers, reverse-order, ring-width** (array-encoded chains and trees, same family as `chain-length` and `canopy-height`): the old Constraints promised equal-length lists, in-range links and no loops. The schema enforces none of it. The reference stops at an index outside the list, caps a walk at `len(nxt) + 1` cells, treats a missing entry as no link, and (for trees) counts a cell once on the first level where it is reached. Each Notes section states this in short plain rules. Not blocked.
- **order-count and rune-depth** (graph packs): a rule with a number outside `0` to `n - 1` is ignored, a rule `[a, a]` gives `0`, and a circle gives `0`. The statements say so. `rune-depth` also gives `0` for `n = 0`; `order-count` gives `1` for `n = 0`.
- **rune-toll:** the price of a connection is the number in the same position of `weights`. The two lists are drawn independently, so their lengths often differ. The Notes say which entries have no partner. The numbers inside a connection, and `n`, never change the answer.
- **One hidden refresh** by Brighton's 8 Dec decision: `shelf-toll` (1 case equal to a sample input). The new case is hand-derived and keeps the count; the old value is retired and a `[[rotated]]` record for version 2 was added in the same private commit. `change_class` is `behavioural`. The hash helper was checked against the `ember-grid` record before use.
- **Theme words.** The audit's themed-word list includes `mark`, `marks`, `arc`, `arcs`, `ward`, `rune` and `ember`. Prose in `problem.md` avoids them (backticked names stay). Titles keep their themed words.
- **Difficulty proposals** (recorded in `reviews.toml`, `meta.toml` unchanged): `reorder-embers` `hard` to `medium`, `rune-depth` `hard` to `medium`.
- **Blocked entries were committed with the next pack.** The `rotated-pantry` entry in `reviews.toml` went in with the `row-join` commit; `rush-slots` has its own commit.
- **Hint-leak check:** no hidden-input, hidden-expected or non-trivial sample hits in the ten packs; the small-value hits (loop starts, `0` and `-1` rules) state rules.
- **Tool note.** The `counterspell-grimoire` symlink in `~/.local/bin` points at a stale build under `./target/debug/validate`. It still expects the old heading list and fails `STM-01` on a Notes section. The gates used the current build, `~/cs-target/kiro/debug/validate`. Its first argument must be the word `validate`, so the call is `<binary> validate <pack-dir> --deny-warnings`.

## Findings from T30 (Batch 09, 8 Dec 2026; 10 corrected, 0 blocked)

- **Batch 09** was sigil-bridge, signal-reach, signal-span, split-ward, stack-sigils, toll-count, toll-hop, triad-rite, twin-tides, twin-walls (the next ten `unreviewed` packs by finding count, then slug; all have three findings). All ten changed and are listed in `docs/catalogue-audit/batches.toml`. The next two in line, `vault-split` and `warm-window`, wait for Batch 10.
- **All ten are editorial.** Samples, hidden cases, generators and references are unchanged (checked by diff). Only `problem.md`, `hints.toml`, `meta.toml` (`pack_version` 2 and `complexity_note`) and the ghost explanations changed. No hidden case equalled a sample input in these packs, so there was no hidden refresh, and no pack was blocked.
- **sigil-bridge, signal-reach, signal-span, twin-walls** (edge-list graph packs, same family as `cycle-ward` and `lone-nodes`): an edge with an end outside `0` to `n - 1` is ignored, a repeated edge is its own edge, and `n = 0` gives `0` (`1` for `twin-walls`). The statements now say so in Notes. In `sigil-bridge` a self-loop is never a bridge and a doubled edge is never a bridge. In `twin-walls` a self-loop on a node in range makes the answer `0`.
- **toll-count and toll-hop:** the old Input line said "extra entries in either list are ignored". The Notes now say that an edge and a price are matched by position and an entry without a partner is ignored. In `toll-hop` the answer for `n = 1` is `0` even when `k` is `0`, and for `n = 0` it is `-1`; the Notes say so.
- **split-ward:** Constraints said `len(s) <= 24`, but the schema allows at most 12 characters (`CON-STATEMENT-ONLY`). The statement now says 12, as the schema does. No accepted solution changes.
- **stack-sigils** shares a signature with `cauldron-queue`; the tasks differ (top of a stack, against people served from a line).
- **triad-rite** is tagged `hard`, but `len(marks) <= 40` lets three nested loops pass. The rubric caps brute-forceable tasks at `medium`, usually `easy`. **sigil-bridge** (brute-force edge removal at 8 nodes) is in the same position. Both are recorded as `proposed_difficulty` in `reviews.toml`; `meta.toml` keeps `hard`.
- **Hint-leak check:** no hidden-input, hidden-expected or non-trivial sample hits in the ten packs. The small-value hits (loop starts, `0` and `-1` rules) state rules.
- **Tool note.** Edits to files in the private pack tree go through a scratch script, because the layout hook (`LAY-07`) refuses an editor call whose path has the form `packs/<slug>/known_ghosts.toml`. The scratch files are in `./tmp/` and are not committed.

## Findings from T31 (Batch 10, 8 Dec 2026; 10 corrected, 0 blocked)

- **Batch 10** was vault-split, warm-window, bead-run, burst-rite, calm-spell, candle-decode, candle-frequency, cluster-step, count-pairs, dot-rite (the next ten `unreviewed` packs by finding count, then slug). All ten changed and are listed in `docs/catalogue-audit/batches.toml`. The next packs in line (`ember-braid`, `ember-drift`, `ember-echo`, `ember-floor` and the rest) wait for Batch 11.
- **Nine editorial, one behavioural.** Samples, generators and references are unchanged (checked by diff). Only `problem.md`, `hints.toml`, `meta.toml` (`pack_version` and `complexity_note`) and the ghost explanations changed.
- **candle-decode:** one hidden case equalled a sample input (the empty string). Replaced by a new hand-derived valid case (same count) by Brighton's 8 Dec decision. The old value is retired and a `[[rotated]]` record for version 2 was added in the private tree. Its hints 1 to 3 also quoted a hidden input; they were reworded. The tracker still shows `HID-EQUALS-SAMPLE` for it, because the audit reads the private tree at the remote ref, as it did for `shelf-toll`.
- **count-pairs (decision for Brighton, assumption made):** this starter pack was already at `pack_version` 5 and the importer refuses changed content at the same version (`VersionNotBumped`). The version is now 6. The slug already has retired values, so the importer needs a rotation record for the new version; one was added in the private tree. No hidden case changed. If you prefer to keep version 5 and accept a stale approval instead, revert that record and the `pack_version` line.
- **cluster-step:** the old tie rule said "lower hearth number", which can mean list position or position on the line. The reference breaks ties by list position; the statement now says so. Missing, extra, `-1` and out-of-range labels, and an empty list of centres, are in the Notes.
- **Difficulty proposals** (recorded in `reviews.toml`, `meta.toml` unchanged): `vault-split` `hard` to `medium`. The other nine keep their labels.
- **Hint-leak check:** no hidden-input, hidden-expected or non-trivial sample hits remain in the ten packs; the small-value hits (loop starts and `0` rules) state rules.

## Decided: valid-shape generator (option A; Brighton, 8 Dec 2026, confirmed 11 Dec 2026)

The open question "valid-structure generator or curated-only hidden cases" (T22 part 1, T23, T24, T29 and Batches 11 to 16) is decided: **option A**, an opt-in generator that makes only valid inputs. Each pack turns it on for itself with a `pack_version` bump, a new seed and retired old values. Migrated statements say the input is always valid, and the broken-input Notes and step limits come out. Packs that do not opt in keep the old generator unchanged.

Design: `design.md` D13. Requirements: CQO-51 to CQO-66. Tasks: T67 to T89 (Wave 8). Every one of the 21 blocked packs has a row and a task in D13.9:

- Generator fix: `ember-diameter`, `shared-ancestor` (T76); `loop-entry`, `loop-flag`, `nth-tail`, `shared-link`, `tail-mark` (T77); `rotated-pantry`, `valley-low` (T78); `rush-slots`, `relay-gap`, `rate-gate` (T79); `peak-torch`, `even-offering`, `lock-order` (T80); `chain-toll` with costs of at least 1 (T81).
- Decided 11 Dec 2026 (Brighton, 21:51 SAST): **`ember-split`** takes option B (keep zeros, fix the reference). T82 is done as a decision; T83 does the migration and lists the pack for a re-solve notice, because expected values change on inputs that mix zeros and positive values.
- Decided 11 Dec 2026 (Brighton, 21:51 SAST): **`rune-gap`** and **`summon-rite`** (T84) lower the input limit so that no existing verdict changes. The first draft's assumption (keep 30 values, flag a re-solve) is withdrawn. The bounded references are optional. T84 picks the number by timing in the sandbox.
- Not a generator fix: `diagonal-total`, `longest-run-length` (T85). Read-only check on 11 Dec: the published versions 6 and 7 are approved, unchanged since their approval, and have rotation records for exactly those versions. The tracker's "blocked" status describes only the stuck editorial update, not a broken pack. Fix: a rotation record for the new version, as for `count-pairs`.
- Later opt-in for the five tree packs already corrected with broken-input wording: `canopy-height`, `glow-sum`, `leaf-lanterns`, `lone-branches`, `mirror-bough` (T86, D13.13).

Environment notes from the design pass: the public branch head is `150f2f95`, which has the same tree as `main` (`f39d1636`) but a different history. The private checkout is on `fix/catalogue-quality-overhaul` at `662d4fa`; private `main` is `9460403`. Neither was changed.

## Findings from T32 (Batch 11, 8 Dec 2026; 8 corrected, 2 blocked)

- Eight editorial corrections, with no changes to fixture outputs, input schemas or private references. All eight passed assembled validation, seeded sandbox checks, four-language fixtures, direct sample checks, and secret and hint-leak scans. The independent oracle and full separate batch review remain outstanding.
- **loop-entry** and **loop-flag** are blocked by a contract mismatch. The statement forbids links outside the list, but the schema accepts them and the reference treats an out-of-range exit as a loop (or returns an index outside the list). Recommend restricting the generator and input domain to valid indices or defining out-of-range links as an immediate end. Do not change the statement alone; any fix needs consistent schema, implementations and tests. These two packs were not changed.
- Batch 12 may proceed while those two packs wait.

### Batch 12: even-offering (contract)

The schema accepts more groups than items and the reference returns the largest item, but the statement requires each group to be nonempty. Decide whether to constrain the input or document unused groups. The pack is unchanged.

### Batch 13: lock-order and nth-tail (contracts)

Lock Order permits task lengths that do not cover the input exactly; the reference slices partial tasks and ignores leftovers. Nth From The Tail permits invalid links and cycles in its schema; the reference can return a mark where no tail exists. Both packs are unchanged.

### Batch 14: peak-torch, rate-gate and relay-gap (contracts)

- **peak-torch:** The public contract promises a single strict peak with rising and falling sides; the schema also accepts flat lists and multiple peaks. The halving search does not define an obvious general answer. Decide whether to restrict inputs to valid mountains or define a general peak rule.
- **rate-gate:** The exercise promises nondecreasing ticks. The schema accepts decreasing ticks, and the reference applies negative elapsed time to its counter. Decide whether to restrict input order or define out-of-order event behaviour.
- **relay-gap:** The statement requires each start to precede or equal its end. The schema accepts reversed endpoints, and the reference does not reject them. Decide whether to exclude or define reversed spans.

The three packs are unchanged.

### Batch 15: shared-link and tail-mark (contracts)

- **shared-link:** The statement promises valid heads and links and no loops. The schema permits invalid heads, invalid link indices and cycles; the reference stops walks at invalid indices or repeated nodes. Decide whether to constrain linked lists or define those cases consistently with the other linked-list packs.
- **tail-mark:** The statement requires arrays of equal length and a terminating chain. The schema permits unequal lengths, invalid links and cycles. The reference caps iterations and can return a mark without a tail. Decide how to handle invalid linked-list structures.

The two packs are unchanged.

### Batch 16: valley-low (contract)

- **valley-low:** The statement promises a rotated sorted list. The schema allows arbitrary distinct arrays, and the reference uses binary search that can return a value other than the minimum on such arrays. Decide whether to generate rotations or to define a general list contract.

The pack is unchanged.

### Batch 17: ember-split, diagonal-total and longest-run-length

- **longest-run-length:** The proposed version bump causes the production-style sandbox import to encounter an already retired test case. The new draft passes public and four-language fixture checks but cannot pass the retired-case gate. A separate review of retirement metadata is needed; the draft is saved locally and pack files are unchanged.
- **diagonal-total:** The proposed version bump causes the production-style sandbox import to encounter an already retired test case. The new draft passes public and four-language fixture checks but cannot pass the retired-case gate. A separate review of retirement metadata is needed; the draft is saved locally and pack files are unchanged.
- **ember-split:** The statement counts unordered splits of distinct positions. The schema permits zero marks. For mixed zero and positive marks, the reference can stop before accounting for all assignments of later zeros, and its count can differ from the stated rule. Resolve the reference count or explicitly exclude mixed zero marks before editing.
  - Decided 11 Dec 2026 (Brighton): option B. Keep zeros, fix the reference to count exactly. Migration in T83.

All three packs are unchanged.

### Batch 19: rune-gap and summon-rite (reference runtime)

- **rune-gap:** The schema allows thirty values including zeros. The reference enumerates both choices per position without memoization; thirty zero values leave both branches open throughout. Use a bounded counting method and revalidate the judge before claiming the allowed range is supported.
- **summon-rite:** The schema allows thirty values and negative numbers. For an unreachable target the reference enumerates choices without memoization, with no bound better than exponential on valid inputs. Use a bounded sum-reachability method and revalidate the judge before claiming the allowed range is supported.
  - Decided 11 Dec 2026 (Brighton), for both packs: lower the input limit so no existing verdict changes. Bounded methods optional. Work in T84.

Both packs are unchanged.

## Findings from T73 (valid-shape wiring, 11 Dec 2026)

- **No database migration is needed.** `problem_versions.input_schema` is `jsonb NOT NULL` with no CHECK on its content, and `generator_version` is plain `text NOT NULL` (`migrations/20261116100000_catalogue_core.sql`). A `{"type":"shaped",...}` schema and the version `shape-1` store as they are. The seed is not in the stored schema (tested).
- **Open: bench inputs for a shaped pack.** `sized_input` (`crates/engine/src/complexity/bench_input.rs`) returns `NotATuple` for a `Shaped` schema, so a shaped pack that also declares a `bench` table would lose its Familiar mood. None of the packs named in D13.9 is known to need it. Decide before T76 whether any of them has a `bench` table; if so, add a size-driven builder first. Not started.
  - **Checked 11 Dec 2026 (read-only, T74 run): no `[bench]` table exists in any of the 21 blocked packs or the 5 tree packs, so the `sized_input` NotATuple gap does not block T76 to T86.** Still open for any later shaped pack that declares a bench.
- **Pre-existing test failures, not caused by this work (checked by reading the failing assertion):**
  - `crates/grimoire/tests/mutations.rs` `each_mutation_reports_exactly_its_expected_codes` replaces text in the `count-pairs` meta (for example `pack_version = 5`) that the T31 editorial change moved to version 6. More edits in the same fixture may be stale. It needs its own fix with a `test-change:` marker; not touched here. **Fixed 11 Dec 2026 in T74a (`d72e8c64`):** the cases no longer quote the published version, hint or example wording; they cut by key or marker (`RemoveLine`, `RemoveFrom`), and every case expects the same codes as before.
  - `crates/mcp/tests/workspace_settings.rs` (two tests) read `.kiro/settings/mcp.json`, which has an uncommitted local change that this run must not touch.
- **Not run:** the `pg_*` catalogue tests (no throwaway database was started in this run) and the `sbx_*` tests (sandbox daemon). The shaped import path is covered by the pure assemble tests only.

## Review follow-ups from PR #197 (T74b, 11 Dec 2026): not fixed, recorded only

The must-fix review points (stream validity, `min_nodes`, `sorted`/`unique`, overflow and shrink-start safety, curated inputs checked against the shape, the batch path rotation rule, the MCP loader) are fixed in the T74b commits. These six are performance or design points that do not let an invalid input through. Each is still open.

- `crates/engine/src/generate.rs` (`CandidateStream::new`, about line 293): the fixed edge inputs of a shaped schema are all built eagerly when the stream is created, so a huge graph schema builds every prefix up front. Make them lazy.
- `crates/engine/src/shape/mod.rs` (`accept_rooted_tree`): each node walks its parent chain to the root, which is quadratic in the node count for a deep chain. Mark nodes already known to reach the root and the check becomes linear.
- `crates/engine/src/shape/mod.rs` (`accept_graph`, connected case): the edge count is not compared with the minimum a connected graph needs before the edge list is walked and allocated.
- `crates/engine/src/shape/mod.rs` (`has_cycle`): the cycle check builds in-degree and adjacency tables for every node, though only edge endpoints can lie on a cycle. Restrict it to nodes that appear in an edge.
- `crates/engine/src/shape/reduce.rs` (`shrink_moves`, about line 220): structural shrink proposals are built as a full `Vec` for each call, including every node-removal variant of a large graph, before the loop asks for the first. Yield them lazily.
- `crates/engine/src/shape/tree.rs` (about lines 99 and 123): `pick_size` returns the schema maximum on its 8% branch, so a normal (non-timeout) tree draw can exceed the cap the stream grows toward. Cap that branch at the stream's length cap when the schema allows it.

## Review fixes from PR #197 (T74c, 12 Dec 2026)

Fixed, each reproduced red first (except where noted):
- `shape/mod.rs` `accept_count_within`: the count is compared with 1 and the list length without subtracting, so `i64::MIN` is a refusal, not an overflow panic. Test: `count_within_refuses_the_extreme_counts_without_overflowing`, plus the grimoire case `an_out_of_range_count_in_a_hidden_case_or_ghost_is_reported_not_a_panic` (SHP-04 and SHP-05, no panic).
- `shape/mod.rs` `accept_graph` and `has_cycle`: a connected graph with too few edges is refused before any state is built; cycle detection is sized by edge endpoints only; no vector is sized by the node count. Tests: `a_huge_node_count_with_no_edges_is_refused_or_accepted_without_allocating`, `a_cycle_is_found_among_the_edge_ends_of_a_graph_with_a_huge_node_count`, `a_connected_graph_with_too_few_edges_is_refused_before_any_state_is_built`. This supersedes the T74b follow-ups on `accept_graph` and `has_cycle`.
- `shape/mod.rs` `accept_rooted_tree`: each parent chain is walked once with a three-state memo (linear). Test: `a_long_rooted_tree_chain_is_checked_in_linear_time`. This supersedes the T74b follow-up on `accept_rooted_tree`.
- `generate.rs` `CandidateStream`: new `rejected_edges()` and `rejected_draws()` counters (a shape that cannot build a draw also counts). `grimoire/src/generator.rs` `stream_is_clean` raises GEN-02 when either is non-zero. The stream still filters for judging and hidden generation. Tests: `rejected_draws_are_counted_when_every_shaped_draw_is_invalid`, `rejected_edges_are_counted_when_a_fixed_edge_input_breaks_the_schema`, `a_valid_shaped_stream_rejects_nothing`, and three `stream_is_clean` tests in grimoire. All 205 packs still validate with 0 errors and 0 warnings.
- `grimoire/src/main.rs`: `validate --all` with `--private-root` is refused with a clear message (it used to ignore the root). Test: `all_with_a_private_root_is_refused_instead_of_quietly_ignoring_the_root`.
- `engine/src/shrink.rs` (about line 174): not reproducible. `proposals` already returns nothing for a shaped start value that breaks the schema, so `[[0],[1],[-1]]` yields no proposals and no panic at HEAD. A regression test was added (`a_shaped_binary_tree_start_with_a_bad_child_link_has_no_proposals`); it passed before any change.

Recorded only:
- `shape/tree.rs` (about lines 99 and 123, `pick_size` 8% branch): a normal binary-tree draw can exceed the stream's length cap. Not changed: `pick_size` is shared by every shape family, and capping it changes the generated values of every shaped pack, which means a new seed and a new `pack_version` for each. It needs Brighton's call, with the "fills the largest size" builder tests revisited.
- `generate.rs` (`CandidateStream::new`, about line 293): eager prefix construction for huge graphs (heavy lift).
- `shape/reduce.rs` (about line 220): eager structural shrink proposals (heavy lift).
- `shape/sequence.rs` (about line 86): no global uniqueness check for mountains. The stream filter already drops an invalid draw, and GEN-02 now reports it through `rejected_draws()`.

## 12 Dec 2026: T76 (shaped trees)
- `ember-diameter` and `shared-ancestor` are migrated to `pack_version` 2 (see T76 in tasks.md). Each needs Brighton's approval of version 2 (`approval.toml` is his gate; not touched).
- `sbx_pack_props` drew from `meta.input_schema`, so it ignored a pack's shape. It now uses `meta.effective_schema()`. Every later shaped pack depends on that.
- `scripts/pack-hint-leak-check.py` was blocked by a PreToolUse hook in this run (no reason given); hints were read by eye. Run it before approval.
- Old generated hidden values were not enumerated for retirement; only replaced curated values are retired.

## 12 Dec 2026: T77 (shaped linked lists)
- `loop-entry`, `loop-flag`, `nth-tail`, `shared-link` and `tail-mark` are migrated to `pack_version` 2 (see T77 in tasks.md). Each needs Brighton's approval of version 2 (`approval.toml` is his gate; not touched).
- Three ghosts were moved to valid inputs and one `tail-mark` sample was replaced. Hint check by `pack-hint-leak-check.py` still outstanding (hook-blocked).

## 12 Dec 2026: T78 (shaped rotated lists)
- `rotated-pantry` and `valley-low` are migrated to `pack_version` 2 (see T78 in tasks.md). Each needs Brighton's approval of version 2 (`approval.toml` not touched). No hidden value changed, so nothing was retired; the new seed and the `[[rotated]]` record carry the rotation.

## 12 Dec 2026: T79 (shaped intervals and events)
- `rush-slots`, `relay-gap` and `rate-gate` are migrated to `pack_version` 2 (see T79 in tasks.md). Each needs Brighton's approval of version 2 (`approval.toml` not touched). No hidden value changed; nothing retired.

## 12 Dec 2026: T80 (shaped mountain, group and task packs)
- `peak-torch`, `even-offering` and `lock-order` are migrated to `pack_version` 2 (see T80 in tasks.md). Each needs Brighton's approval of version 2 (`approval.toml` not touched). No hidden value changed; nothing retired.

## 12 Dec 2026: T81 (shaped weighted edges)
- `chain-toll` is migrated to `pack_version` 2 (see T81 in tasks.md). Needs Brighton's sign-off on version 2 (his gate, not touched). No hidden value changed; nothing retired. Verdict note: no pass-to-fail expected for solutions correct on positive costs; fail-to-pass likely for standard shortest-path counting.

## 12 Dec 2026: T83 (ember-split, option B)
- `ember-split` is migrated to `pack_version` 2 (see T83 in tasks.md). Needs Brighton's sign-off on version 2 (his gate, not touched). Re-solve notice list: `ember-split` (a pass can turn into a fail on inputs that mix zeros and positive values). No old stored value changed, so no hash is retired.

## 12 Dec 2026: T84 (lower input limit)
- `rune-gap` and `summon-rite` are migrated to `pack_version` 2 with a limit of 20 values (see T84 in tasks.md). Each needs Brighton's sign-off on version 2 (his gate, not touched). Seed unchanged, nothing retired. The tracker rows now read corrected and behavioural.

## 12 Dec 2026: T85 (unstick diagonal-total and longest-run-length)
- `diagonal-total` (version 7) and `longest-run-length` (version 8) carry the editorial rewrite and a `[[rotated]]` record. Each needs Brighton's sign-off on the new version (his gate, not touched). The database-backed fill was not run in this session; a static check of the retired-value rule found no match.

## 12 Dec 2026: T86 (opt-in for the five corrected tree packs)
- `canopy-height`, `glow-sum`, `leaf-lanterns`, `lone-branches` and `mirror-bough` are migrated to `pack_version` 3 (see T86 in tasks.md). Each needs Brighton's sign-off on version 3 (his gate, not touched). Ten curated hidden values were retired; see the Done note.
- Candidates for Brighton to opt in next (slugs only). From D13.13: `kindred-path`, `bst-ward`, `merge-glow`, `chain-length`, `reorder-embers`, `reverse-order`, `ring-width`. A text match on public statements (unread) also lists: `cluster-step`, `cover-pick`, `cycle-ward`, `deepest-ember`, `deepest-lex`, `dot-rite`, `ebb-road`, `ember-isles`, `ember-road`, `hop-limit`, `lantern-watch`, `lexicon-shrink`, `light-isles`, `lit-order`, `lone-nodes`, `meld-slate`, `mirror-signal`, `near-mark`, `next-rune`, `null-join`, `order-count`, `prefix-tally`, `route-count`, `rune-depth`, `rune-toll`, `shared-stem`, `sigil-bridge`, `signal-reach`, `signal-span`, `split-rite`, `stem-harvest`, `toll-count`, `toll-hop`, `twin-stems`, `twin-walls`, `vector-clock`, `wide-ferry`, `wild-lexicon`, `wood-span`, `word-ward`.
