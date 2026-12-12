# Tasks: catalogue-quality-overhaul

Status: draft for gate CQO-W0. Each task is sized for about 30 minutes. Pack batches are larger and are marked.

Markers:
- `[P]` can run in parallel with other tasks in its wave. In this repository only one agent builds at a time, so treat `[P]` as "no ordering constraint".
- `[S]` sequential.
- `[SUPERVISED]` touches approval, hidden data, hooks or the publish path. Brighton reviews the diff first.
- `[HUMAN]` only Brighton or the operator can do it.
- `[GATE]` a checkpoint. Later work waits.

Conventions for every task:
- Production Rust has no `unwrap()`, `expect()` or `unsafe`. Tests may `expect` with a message.
- Red, green, refactor. Write the failing test first and watch it fail for the expected reason.
- Expected values in tests are hand-derived literals. Canary strings for hidden data are fixed values such as `CANARY-HIDDEN-cqo`.
- Every Rust task ends with a Rust lesson of 3 to 5 plain lines.
- Rust gate: `cargo fmt --all -- --check`, `CARGO_BUILD_JOBS=4 cargo clippy --workspace --all-targets --all-features --locked -- -D warnings`, `CARGO_BUILD_JOBS=4 cargo test --workspace --all-features --locked`. One cargo command at a time, one `./target` tree.
- Web gate: `cd web && npm run check && npm run build && npm run test`.
- No task prints, logs or commits a hidden value. Run `scripts/pack-secret-scan.sh` on any report before it is written to the public tree.
- No task runs pack code on the host.
- No task commits, pushes or merges until Brighton names the branch and says yes (Q1).

## Progress counters (updated by hand at the end of each batch; the tracker is the source)

Total 205 · reviewed 0 · corrected 85 · verified 0 · blocked 5

---

## Wave 0: approval and decisions

- [x] **CQO-W0 [GATE] [HUMAN] (15 min) Approve this spec and answer Q1 to Q7**
  - Done 7 Dec 2026. Q1 to Q8 answered (Q7 defaulted), recorded in `docs/kiro-log/catalogue-quality-overhaul-blockers.md` and `.kiro/steering/brighton-decisions.md`. Q9 (solved status for replaced packs) is open and does not block edits.
  - Branch work done 7 Dec: both repos are on `fix/catalogue-quality-overhaul`; two worktrees removed; the guard allows exactly that branch name (`scripts/kiro-hooks/branch-allow.txt`, 39 guard tests pass).

---

## Wave 1: inventory and tracker (done in discovery, to be committed)

- [x] **T01 Audit script and tracker** (`scripts/pack-audit.py`, `docs/catalogue-audit/tracker.toml`, `SUMMARY.md`)
  - Done 6 Dec 2026: 205 public packs, 205 private halves on `origin/main`, tracker written, manual fields preserved on re-run.
  - Remaining: add a test (T02) and commit after Q1.
- [ ] **T02 [S] Test the audit script** (`scripts/tests/pack_audit_test.py`)
  - Build a fixture pack tree under a temp dir with one pack per defect class (outside-schema hidden case, example with wrong argument count, contradictory bounds, "whole number" with negatives, escaped backtick). Assert each deterministic code fires on exactly its pack and that a clean fixture has none. Assert a manual field survives a second run.
  - Verify: `python3 -m unittest scripts/tests/pack_audit_test.py`.
- [ ] **T03 [S] Pack-secret check for reports** (`scripts/pack-secret-scan.sh` usage)
  - Run the scan over `docs/catalogue-audit/`. Add a canary test: a tracker line containing a fixture hidden value makes the scan fail.
  - Verify: scan exits 0 on the real files and 1 on the canary fixture.

---

## Wave 2: page and importer (no pack changes)

- [x] **T04 [S] Drop the duplicated title** (`web/src/lib/workspace/spell-view.ts`, `spell-view.test.ts`)
  - Red: a statement starting `# Title` with `problem.title === 'Title'` must not produce a heading block with that text. Green: add a `title` flag to `dedupeStatement`, set from `problem.title` in `spellView`. A heading that differs from the title stays.
  - Verify: web gate.
  - Done 7 Dec 2026 (`f94f5a8d`).
- [ ] **T05 [S] Sample explanations: grimoire** (`crates/grimoire/src/meta.rs`, `samples.rs`)
  - Red: `[[samples]] explanation = "..."` parses; 241 characters is `EXP-01`; HTML is `EXP-01`; absent is allowed. Green: add the optional field to the sample struct and the check. Old packs still parse (no `deny_unknown_fields` regression: add the key to the allowed set).
  - Verify: Rust gate for `counterspell-grimoire`.
- [ ] **T06 [S] Sample explanations: importer and API** (`crates/catalogue-cli/src/load.rs`, `crates/judge/src/catalogue/`, `crates/server/src/catalogue/`)
  - Red: a sample with an explanation reaches `examples[].explanation` in the API JSON; a sample without it omits the key. Green: carry the field. No migration is needed if `examples` is stored as JSON; confirm in `migrations/` first. If a column change is needed, stop and ask (Q-migration).
  - Verify: Rust gate; `pg_` tests when the throwaway database is available.
- [ ] **T07 [S] Sample explanations: web** (`web/src/lib/api/types.ts`, `spell-view.ts`, `SpellTab.svelte`, tests)
  - Red: `parseSample` keeps `explanation` (string, max 240) and rejects a non-string. `formatSampleRow` returns it. Green: render it under the row as plain text. Use Steel Night tokens, Geist 15/24 body, no new motion. Apply `.kiro/skills/impeccable` and `svelte-core-bestpractices`.
  - Verify: web gate. Visual check of one simple, one graph-like and one matrix pack (T08).
- [ ] **T08 [S] Render regression tests** (`web/src/lib/workspace/*.test.ts`)
  - One test per CQO-33 item: duplicate title, duplicate constraints, duplicate examples, duplicate signature, literal backticks (an escaped backtick in input shows as text, not as code), stale content after a version change (new `statementMarkdown` replaces old blocks), nested-array sample formatting.
  - Verify: web gate.
- [ ] **T09 [S] Look at it in a browser** (`.kiro/specs/catalogue-quality-overhaul/render-evidence.md`)
  - Run the dev stack, open `alloc-rite` (simple), `ebb-road` (graph encoding), `bst-ward` (tree encoding), `bit-count` (large numbers) and `grid-nook` (nested arrays) at 1440 wide and 390 wide. Record what was seen. Playwright is allowed (16 Nov decision) if the stack runs. Otherwise mark `[HUMAN]` with the exact URLs.

---

## Wave 3: validator

All tasks: `counterspell-grimoire`. Each adds its codes to `codes.rs` (and the `ALL` list and the uniqueness test), writes tests first, and updates `packs/README.md`.

- [ ] **T10 [S] `HID-01`, `HID-02`, `HID-04`** (`hidden.rs`, `pack.rs`)
  - Red: a fixture with a hidden case outside the schema fires `HID-01` with pointer `/case/<i>/input` and no value in the message; a case equal to a sample, a ghost input or another case fires `HID-02`; fewer than 8 cases, a missing `why`, or the wrong expected type fires `HID-04`. Public-only mode skips with a note.
- [ ] **T11 [S] `HID-03`** (retired values)
  - Implement the hash check already specified. Canary test: a retired hash match reports the pointer only.
- [ ] **T12 [S] `STM-03`, `STM-04`** (`statement.rs`)
  - Example bullets match authored samples and the function's argument count; each parameter appears as a bullet in `## Input`. Fixtures: `digit-rite` shape (wrong expected), `kindred-path` shape (wrong argument count), a missing parameter.
- [ ] **T13 [P] `STM-05`, `STM-07`, `STM-10`** (`statement.rs`)
  - Escaped or unbalanced backticks; "whole number" with a negative bound; empty or misplaced `## Notes`. Update `HEADINGS` handling so `Notes` is optional between `Output` and `Examples`.
- [ ] **T14 [S] `STM-06`** (`statement.rs`, `meta.rs`)
  - Statement numbers versus schema bounds, with `2^k` and `10^k` evaluation. Fixture: the `bit-count` shape (`2^53 - 1`, `2^60` and schema `9007199254740991`).
- [ ] **T15 [P] `MET-10`, `MET-11`, `MET-12`, `TAX-01`** (`meta.rs`)
  - Subtitle rules; safe integer range and bit-width; accumulator warning; retired and unknown taxonomy. Add `[[retired_concepts]]` parsing to `catalogue.toml` handling.
- [ ] **T16 [P] `STM-08`, `STM-09`** (`statement.rs`, `packs/style.toml`)
  - Themed-jargon warning from `packs/style.toml`; word and sentence-length warnings. The list starts with the ten words in the brief and the wider list in `scripts/pack-audit.py` (sigils, embers, lanterns, vault, petitioners and similar). Since 7 Dec 2026 22:15 it flags themed wording anywhere in the contract text, the Task/scenario paragraph included; only the `# Title` line and text in backticks (function and parameter names) are exempt. `scripts/pack-audit.py` already does this. Format v2's optional `## Notes` heading is accepted by the validator (done in T22 part 1); the empty-Notes check (`STM-10`) is still open.
- [ ] **T17 [S] `DUP-01`** (`contract.rs`)
  - Normalised contract fingerprint (parameter types, return type, schema bounds). Warn when another pack matches and concepts overlap. `--all` mode only.
- [ ] **T18 [S] `DES-01`** (`design.rs`)
  - Private `design.md` keys and `distinct_from` slugs. Required for a new pack or one whose `pack_version` is higher than its last approved version; legacy packs are exempt until their batch.
- [ ] **T19 [S] [SUPERVISED] Wire the new checks into `scripts/pack-batch.sh`, `scripts/pack-assemble.sh` callers and CI** (`.github/workflows/ci.yml`)
  - Public CI keeps `--public`. A separate documented operator command validates assembled trees. CI wiring waits for Q4.
  - Verify: CI dry run is not possible locally. Run the commands CI runs.
- [ ] **T20 [S] Run the validator on all 205 packs** (`docs/catalogue-audit/validator-baseline.md`)
  - Counts per code and pack list only. This is the baseline the batches reduce to zero errors. Update the tracker's finding lists.

---

## Wave 4: existing pack remediation

Rules for every batch:

- Work from the tracker. A batch is the next 10 packs with `review_status = "unreviewed"`, ordered by defect count, then slug. Hard-defect packs go first: `digit-rite`, `kindred-path`, `bit-count`, `bit-isolate`, `ember-partition`, `rune-brackets`, `slice-count`, `tally-frames`, `sigil-board`, `retry-dedup`.
- For each pack, read `problem.md`, `meta.toml`, `hints.toml`, `originality.md`, and from the private tree `reference/solution.py`, `hidden.toml`, `generator.toml`, `known_ghosts.toml`, `incorrect/*.py`. Reading hidden values in a session is allowed. Writing them anywhere public is not.
- Write the tracker entry first (defects found, proposed class), then fix, then record the corrections.
- A wording-only change must leave samples, hidden cases and reference untouched. Check by diff.
- A pack whose contract is wrong gets a **behavioural** class, a bumped `pack_version`, and waits for approval (CQO-3, CQO-41).
- After each batch: validator, sandbox run with oracle, `pack-secret-scan.sh`, `pack-review-digest.sh`, tracker totals updated.
- Per-pack checklist: statement clarity, input spec, output spec, examples, constraints, difficulty, tags, hints, reference, hidden cases, generator, ghosts, educational value, duplicates, cross-language fit.

Known findings to verify (do not assume): `alloc-rite`, `min-add`, `bead-run`, `lru-rite`, `key-last`, `dot-rite`, `row-join`, `mod-toll`, `ebb-road`, `bst-ward`, `toll-hop`, `glow-sum`, `nth-tail`, `rune-gap`, `bit-count`, `loop-flag`, `rune-dial`, `wall-span`, `rect-span`, `kth-ember`, `tail-mark`, `near-mark`, `lit-order`, `key-count`, `word-ward`, `null-join`, `grid-nook`, `top-marks`, `quad-mark`, `brew-pace`, `join-span`, `rate-gate`, `norm-rite`, `rank-gain`, `next-rune`, `wood-span`, `ward-rows`, `rune-toll`, `mask-rite`, `coin-rite`, `wrap-rite`. The audit also confirmed `digit-rite` (statement example is wrong; the reference and sample agree) and `kindred-path` (example arity and an Input/Constraints contradiction).

- [x] **T21 [HUMAN] [GATE] Q1 and Q3 answered, branch named, sandbox ready** before any batch. Done 7 Dec 2026. The first real container run is part of T22 and proves the local daemon.
- [x] **T21b [S] [SUPERVISED] Tone checkpoint.** Answered 7 Dec 2026. The 22:11 SAST answer (keep the first draft's voice) was replaced at 22:15 SAST by the beginner voice: plain everyday language with concrete terms, short sentences, exactly what the input is, what to compute and what to return; theme at most a title or name, or one short flavour line that is explained in plain terms; no undefined jargon; each example shows input, output and a one-line plain reason. Traps stay out of public examples, and the `graphs` track is added via T45 (unchanged). `docs/catalogue-audit/tone-samples.md` was rewritten for `alloc-rite`, `bst-ward` and `ebb-road` in this voice (`1007fca3`) and no pack file was changed for it. The voice applies to every pack from the first batch onward. See `brighton-decisions.md`.
- [x] **T21c [S] [SUPERVISED] `scripts/pack-approve-batch.sh`.** Brighton runs it; agents never do (hooks block them). It takes a batch name, recomputes each pack's hash with `pack-assemble.sh`, refuses unless clean validator, sandbox, oracle and review reports exist for that exact hash, writes the records into the private tree, and prints the commit command. Test with fixture trees and a fake report folder. Document the exact command in `docs/catalogue-operations.md`.
  - Done 7 Dec 2026. `scripts/pack-approve-batch.sh`, `scripts/pack-report-stamp.sh` (writes the hash-keyed reports), `docs/catalogue-audit/batches.toml` (the pack list per batch) and `scripts/tests/pack-approve-batch-test.sh` (22 checks on throw-away fixture repositories). It writes the importer's content hash (`pack-content-hash-git.py`), not the `pack-assemble.sh` manifest hash, which also covers `fixtures/`; `pack-assemble.sh` runs as the layout check. Gaps for Batch 01: no `oracle` report (T51 does not exist; `--waive-oracle` is Brighton's choice) and no `review` report (no independent reviewer session has scored the ten packs yet). See the blockers log and `docs/catalogue-operations.md`.
- [x] **T22 Batch 01 (10 packs, hard defects first)** (done 7 Dec 2026: `digit-rite`, `kindred-path`, `bit-count`, `bit-isolate`, `ember-partition`, `rune-brackets`, `slice-count`, `tally-frames`, `sigil-board`, `retry-dedup` corrected; every sandbox and fixture gate passed on the local rootless daemon; the independent oracle and review reports are still missing) · [x] **T23 Batch 02** (done 8 Dec 2026: `calm-gaps`, `ring-haul`, `wood-span`, `coin-rite`, `ember-road`, `first-free`, `idle-stretch`, `merge-glow` corrected; `chain-toll` and `ember-diameter` blocked, see the blockers log; validator, sandbox and four-language fixture gates passed for the eight on the local rootless daemon) · [x] **T24 Batch 03** (done 8 Dec 2026: `key-count`, `lantern-watch`, `near-mark`, `prefix-echoes`, `shared-sigils`, `twin-ledgers`, `wide-ferry`, `brew-pace`, `bst-ward` corrected; `shared-ancestor` blocked, see the blockers log; the same gates passed for the nine) · [x] **T25 Batch 04** (done 8 Dec 2026: `candle-compact`, `canopy-height`, `cauldron-queue`, `chain-length`, `climb-rite`, `closest-quota`, `collinear-marks`, `corner-turns`, `count-below`, `cover-span` corrected; same gates passed on the local rootless daemon; no pack blocked) · [x] **T26 Batch 05** (done 8 Dec 2026: `cycle-ward`, `deepest-ember`, `depend-rite`, `double-book`, `drift-alarm`, `ebb-road`, `ember-edges`, `ember-grid`, `ember-index`, `ember-isles` corrected; same gates passed on the local rootless daemon; no pack blocked)
- [x] **T27 Batch 06** (done 8 Dec 2026: `ember-slate`, `first-clear`, `gap-blocks`, `glow-sum`, `grille-toll`, `group-tally`, `harvest-quota`, `highest-floor`, `join-span`, `leaf-lanterns` corrected; same gates passed on the local rootless daemon; no pack blocked) · [x] **T28 Batch 07** (done 8 Dec 2026: `light-isles`, `lit-combos`, `lit-order`, `lone-branches`, `lone-nodes`, `longest-rite`, `mark-cover`, `min-add`, `mirror-bough`, `nest-count` corrected; same gates passed on the local rootless daemon; no pack blocked) · [x] **T29 Batch 08** (done 8 Dec 2026: `order-count`, `reorder-embers`, `reverse-order`, `ring-width`, `row-join`, `rune-depth`, `rune-toll`, `shelf-toll` corrected; `rotated-pantry` and `rush-slots` blocked (`BLOCKED-generator`), see the blockers log; validator, sandbox and four-language fixture gates passed for the eight on the local rootless daemon) · [x] **T30 Batch 09** (done 8 Dec 2026: `sigil-bridge`, `signal-reach`, `signal-span`, `split-ward`, `stack-sigils`, `toll-count`, `toll-hop`, `triad-rite`, `twin-tides`, `twin-walls` corrected; same gates passed on the local rootless daemon; no pack blocked) · [x] **T31 Batch 10** (done 8 Dec 2026: `vault-split`, `warm-window`, `bead-run`, `burst-rite`, `calm-spell`, `candle-decode`, `candle-frequency`, `cluster-step`, `count-pairs`, `dot-rite` corrected; same gates passed on the local rootless daemon; no pack blocked)
- [x] **T32 Batch 11** (8 editorial corrections pass local gates; loop-entry and loop-flag blocked by contract mismatch; independent oracle/review pending) · [x] **T33 Batch 12** (9 editorial corrections pass local gates; even-offering blocked by a contract mismatch; independent oracle/review pending) · [x] **T34 Batch 13** (8 editorial corrections pass local gates; lock-order and nth-tail have conflicting contracts; independent oracle/review pending) · [x] **T35 Batch 14** (7 editorial corrections pass local gates; peak-torch, rate-gate and relay-gap have conflicting input rules; independent oracle/review pending) · [x] **T36 Batch 15** (8 editorial corrections pass local gates; shared-link and tail-mark have conflicting linked-list contracts; independent oracle/review pending)
- [x] **T37 Batch 16** (9 editorial corrections pass local gates; valley-low has a conflicting rotation contract; independent oracle/review pending) · [x] **T38 Batch 17** (7 editorial corrections pass local gates; ember-split has a zero-mark contract mismatch and diagonal-total and longest-run-length were stopped by the retired-case gate; independent oracle/review pending) · [x] **T39 Batch 18** (10 editorial corrections pass local gates; independent oracle/review pending) · [x] **T40 Batch 19** (8 editorial corrections pass local gates; rune-gap and summon-rite have exponential reference runtime on valid inputs; independent oracle/review pending) · [x] **T41 Batch 20** (10 editorial corrections pass local gates; independent oracle/review pending)
- [x] **T42 Batch 21 (the last 5 packs)** (5 editorial corrections pass local gates; no unreviewed packs; independent oracle/review pending)
  - Each batch is one commit per pack in the public repo (`catalogue-quality-overhaul T<nn>: <slug> <class>`) and one per pack in the private repo, staged by path.
  - Each batch ends by recording counts in the tracker and the progress line above.
- [ ] **T43 Duplicate and value assessment** (`docs/catalogue-audit/duplicates.md`)
  - Take the 26 same-contract clusters and every `DUP-01` hit. For each, decide: legitimate progression (document the difference in both packs' `design.md` or tracker), merge candidate, or redesign candidate. Specific starting point: `rune-gap` and `mask-rite` (subset counting), `grid-nook`, `grille-paths`, and the tree and linked-list families.
  - Output is a recommendation list. Replacing or retiring a published pack is a decision for Brighton (Q6).
- [ ] **T44 Difficulty and taxonomy report** (`docs/catalogue-audit/difficulty-and-taxonomy.md`)
  - Before and after tables. The `systems` split (D6) goes through T45.
- [ ] **T45 [SUPERVISED] Taxonomy migration** (`packs/catalogue.toml`, importer, `migrations/` if needed)
  - Add the four split concepts and the `[[retired_concepts]]` alias. Red: a filter on `systems` still returns its packs through the alias. Do not run a production migration (CQO-3).

---

## Wave 5: authoring pipeline

- [ ] **T46 [S] Design stage S1b** (`.kiro/pipeline/prompts/S1b.md`, `.kiro/pipeline/checklists/author.md`, `crates/grimoire/src/pipeline/mod.rs`)
  - Add S1b to the stage table and state model, write its prompt, add the design-record key list and refusal reasons (unsupported type, unrepresentable range, unsupported return). Test: a state file at S2 without a design record is refused.
- [ ] **T47 [S] Rewrite the statement stage** (`.kiro/pipeline/prompts/S2.md`)
  - Format v2 (D3), parameter bullets, encoding snippets, "complete first, then concise", natural English, define each technical term once, themed words allowed only in the scenario sentence. Add one good and one bad example drawn from the audit (anonymised, no hidden values).
- [ ] **T48 [S] Update author and reviewer checklists** (`.kiro/pipeline/checklists/author.md`, `reviewer.md`)
  - Add AU-12 onward and RV categories from D10. Keep IDs stable for existing items.
- [ ] **T49 [S] Update `grimoire-pack-authoring` and `pack-review` skills** (`.kiro/skills/`)
  - Remove "Keep it short". Add the format v2 summary, the difficulty rubric, the cross-language rules and the independence rule for reviewers. Remove any text that assumes the old combined layout. `kiro-power/skills/author-problem/SKILL.md` gets the same changes.
- [ ] **T50 [S] Stage prompts S3 to S12** (`.kiro/pipeline/prompts/`)
  - S3 (schema and metadata): JS-safe ranges, subtitle, explanations. S5 (hidden tests): hand-derived values, no reference-generated expected values, the `HID-*` checks. S6 (ghosts): realistic beginner mistakes. S10/S11: oracle run. S12: review gates.
- [ ] **T51 [S] Oracle runner** (`crates/catalogue-cli/src/pack_runner.rs`, `crates/grimoire/src/oracle.rs`)
  - `ORC-01`: reference versus `oracle/solution.py` on samples, hidden cases and 300 generated inputs, through the existing `PackRunner` in the sandbox only. Test with `FakeRunner` (no daemon). Real-daemon test is `sbx_` and `#[ignore]`.
- [ ] **T52 [SUPERVISED] MCP authoring tools** (`crates/mcp/`)
  - `validate_pack` reports the new codes. Add a `check_contract` tool (read-only: format v2, constraints versus schema, duplicate candidates). No tool writes `approval.toml` or sets `published`.
- [ ] **T53 [S] Hooks** (`.kiro/hooks/`)
  - A hook that runs `counterspell-grimoire validate` on a pack after a `problem.md` or `meta.toml` edit. A hook that refuses to save a file under `packs/` that contains a hidden-value canary.
- [ ] **T54 [S] Fixture packs** (`crates/grimoire/tests/fixtures/`)
  - Defective fixtures, one defect each (ambiguous statement missing a parameter, wrong example, contradictory bounds, out-of-schema hidden case, unsafe JS range, themed-jargon contract, duplicate contract). Good fixtures, two or three, that pass every deterministic check. All fixtures are invented problems with invented values.
- [ ] **T55 [S] Reviewer rejection tests** (`.kiro/pipeline/` and `scripts/tests/`)
  - A scripted check that the reviewer checklist, run against the defective fixtures, produces at least one `blocker` or open `major` per fixture and no hidden value in the output. Semantic judgement stays manual; the test checks the report shape and the gate arithmetic (`crates/grimoire/src/pipeline/review.rs`).
- [ ] **T56 [S] Failure and correction loop test** (`pipeline/loop_cap.rs` tests)
  - A failed round returns the pack to the stage named by the finding, the round counter restarts only for a new hash, and three failed rounds stop the pack.

---

## Wave 6: end-to-end verification

- [ ] **T57 [S] Full validator run, all 205 packs, zero errors** (assembled trees). Counts in `docs/catalogue-audit/validator-final.md`.
- [ ] **T58 [S] Full sandbox run with oracle for every pack.** `[HUMAN]` if the rootless daemon is not ready (Q3). Report pass counts per code only.
- [ ] **T59 [S] Importer dry run** (`counterspell-catalogue` plan mode only). Expect `approval_mismatch` for every changed pack. That refusal is the correct result until re-approval.
- [ ] **T60 [S] Application check** (render evidence for 8 packs across families). Playwright if available.
- [ ] **T61 [S] Independent review of the whole remediation.** A fresh session, read-only, uses `.kiro/skills/code-review` and the reviewer checklist on a sample of at least 30 packs chosen by the tracker (every behavioural change, every hard-difficulty pack, every `DUP-01` hit, and a random 10). Findings go to `docs/catalogue-audit/independent-review.md`. Fix and re-review until no `blocker` or open `major`.

---

## Wave 7: documentation and delivery

- [ ] **T62 [S] Docs** (`packs/README.md`, `docs/pack-pipeline.md`, `docs/catalogue-operations.md`, `.kiro/steering/grimoire-authoring.md`)
  - Statement format v2, new codes, the design record, the oracle, the gate arithmetic, the tracker, the encoding snippets.
- [ ] **T63 [S] Vault proposal** (`05-Operations/Agent-Proposals/2026-12-<day>-Counterspell-Catalogue-Overhaul.md` in `brighton-hq`, using `Agent-Handoff`)
  - Agents do not edit canonical notes. Write a proposal only after Brighton says yes (Q7).
- [ ] **T64 [S] Compatibility and migration report** (`docs/catalogue-audit/compatibility.md`)
  - Per changed pack: class, old and new `pack_version`, whether solved status is affected, whether bookmarks, hints, ghosts and analytics are affected.
- [ ] **T65 [HUMAN] [GATE] Brighton reviews the digests and re-approves hashes in batches, then says yes to push and open pull requests** in both repositories (the public one and `counterspell-packs-private`).
- [ ] **T66 [S] Final report** (`docs/catalogue-audit/FINAL.md`)
  - Totals from the tracker, deliverable list (1 to 16 in the brief), pull request references, unresolved blockers. Delete any scratch folder (`tmp/`).

---

## Wave 8: valid-shape generator (option A, added 11 Dec 2026)

Brighton chose option A on 8 Dec 2026 and confirmed it on 11 Dec 2026. Requirements CQO-51 to CQO-66, design D13. Tracker on 11 Dec: 184 corrected, 21 blocked.

Order: T67, then T68 to T73 (engine and wiring) in order, then T74 (validator) and T75 (docs). The pack groups T76 to T86 start only after T73, T74 and T75 are merged. T82 can be answered at any time. T85 does not need the new generator and can run at any time. Then T87, T88, T89.

Rules for every pack task in this wave:
- One pack at a time, D13.8 steps 1 to 14, in that order. Public and private commits by path: `catalogue-quality-overhaul T<nn>: <slug> shaped v<new>`.
- Behavioural class, `pack_version` bumped by one from the version in production, new seed, retired values and a `[[rotated]]` record.
- Curated hidden values are derived by hand and only confirmed in the sandbox. Never write a hidden value, a seed or a real shape declaration into a public file, log or report.
- Gates per pack: assembled validation with `--deny-warnings` (including `SHP-*`), sandbox fill, four-language fixture gate with `SBX_CURATED=1`, `scripts/pack-hint-leak-check.py`, `scripts/pack-secret-scan.sh`, then `scripts/pack-report-stamp.sh` for `validator` and `sandbox`.
- Each group adds one batch to `docs/catalogue-audit/batches.toml` (`batch-22` onward) and updates the tracker rows, including the verdict-change note (CQO-65).

- [x] **T67 [S] Design delta for the valid-shape generator** (`requirements.md` CQO-51 to CQO-66, `design.md` D13, this wave, the blockers log, `.kiro/steering/brighton-decisions.md`)
  - Done 11 Dec 2026. Docs only. No pack, crate, script, test or workflow changed.
- [x] **T68 [S] Engine: shape declaration and shape check** (`crates/engine/src/shape/mod.rs`, `schema.rs`, `lib.rs`)
  - Red: `Shape` parses every D13.3 example; an unknown kind or field is an error; `Schema::Shaped` round-trips as JSON; `contains` on a `Shaped` schema refuses a value the base accepts but the shape does not (one hand-written bad input per shape: a node with two parents, a self-loop edge, an unrotated list, a reversed interval, a link out of range, a second cycle, a flat mountain, decreasing ticks, `count = len + 1`, a segment sum off by one). `check_definition` refuses a shape that cannot fit the schema. Unshaped schemas parse and behave exactly as before (existing tests unchanged).
  - Green: `Shape` enum, `accepts`, `check_definition`, the `Shaped` variant.
  - Verify: Rust gate. Rust lesson.
  - Done 11 Dec 2026. Proven: the 12 shape kinds parse from JSON and round-trip, unknown kinds and fields are refused, a hand-written bad input per shape is refused with a fixed reason that holds no value, `check_definition` refuses shapes that cannot fit, unshaped schemas and the 171 existing engine tests are unchanged (188 lib tests green), clippy and the 205-pack public validation (0 errors) are clean. Not yet: builders, stream and shrink (T69 to T72).
- [x] **T69 [S] Engine: tree and graph builders** (`shape/tree.rs`, `shape/graph.rs`)
  - Red: for `binary_tree`, `rooted_tree`, `simple_graph`, `dag`, `weighted_edges`: 2000 inputs over random seeds all pass `contains` (proptest); the same seed gives the same first 50 inputs; `edge_inputs` holds size `0` (when allowed), size `1`, a chain and a star or full shape; relabelling keeps the root at `0`; `node_params` always name a node; `weighted_edges` costs are all at least `1`; each builder can fill the largest schema size.
  - Verify: Rust gate. Rust lesson.
  - Done 11 Dec 2026. Proven: 2000 seeds each for binary_tree (with and without node_params), rooted_tree, simple_graph, dag (connected or not) and weighted_edges (repeats on or off) build only inputs the shaped schema accepts; the same seed gives the same first 50 inputs and two seeds differ; edge inputs hold size 0, size 1, chains, a star or full tree and are all valid; node names are shuffled with the root at 0; node params name a node; costs are at least 1; each builder reaches the schema's largest size; plus a proptest over any seed. Not yet: the stream does not use the builders (T72), so no hunt or fill changes.
- [x] **T70 [S] Engine: linked-list builder** (`shape/linked.rs`)
  - Red: `terminates`, `one_cycle` and `either` modes; `stray_cells = false` puts every cell on a walk; a second head ends or joins the first walk's tail and never loops; `values` has the same length; the same determinism and edge-input tests as T69.
  - Verify: Rust gate. Rust lesson.
  - Done 11 Dec 2026. Proven: terminates, one_cycle and either modes build only valid lists (2000 seeds each), terminates always ends, one_cycle always loops, either makes both kinds; with stray_cells false every cell is on a walk and with true some are not; the value list has the same length; two-head lists always end and both share a tail and stay apart in hundreds of draws; fixed head stays at 0 while other cells are renamed; determinism, empty/one-cell/loop edge inputs and the largest size are checked. Not yet: stream wiring (T72).
- [x] **T71 [S] Engine: sequence builders** (`shape/sequence.rs`)
  - Red: `rotated_sorted` (rotation `0` and length minus one appear early; `target` present and absent), `intervals`, `mountain` (`top_at_ends` both ways; no length the value range cannot fit), `ordered_rows` (ties allowed), `count_within`, `segments` (the sum never passes the flat list's `max_len`). The same determinism and edge-input tests.
  - Verify: Rust gate. Rust lesson.
  - Done 11 Dec 2026. Proven: rotated_sorted (rotation 0 and length-1 early, target present and absent, a narrow value range never over-fills), intervals (equal, touching and nested rows, never reversed), mountain (top at either end both ways, no length the range cannot fit, interior-only when top_at_ends is false), ordered_rows (ties and all-at-one-time), count_within and segments (sum never passes the flat max_len) all build only valid inputs over 2000 seeds with determinism, edge inputs and largest-size checks. Not yet: stream wiring (T72).
- [x] **T72 [S] Engine: stream, shrink and version** (`generate.rs`, `shrink.rs`, `shape/mod.rs`, `lib.rs`)
  - Red: a `CandidateStream` on a `Shaped` schema yields known ghosts, samples, then `edge_inputs`, then built inputs, all valid; the unshaped stream for the existing fixture schemas is unchanged (hand-checked first values and counts); `shrink_moves` returns only valid, strictly smaller inputs; a failing 30-node tree shrinks to at most 3 nodes against a fake oracle within the budget; shaped packs report generator version `shape-1`, unshaped ones `gen-1`.
  - Verify: Rust gate, including `crates/engine/tests/`. Rust lesson.
  - Done 11 Dec 2026. Proven: a shaped stream yields known ghosts (a broken one is skipped and counted), samples, then edge inputs (empty tree first, size 1 included) as Origin::Enumerated, then built inputs, all valid, same seed same stream; the unshaped stream is pinned (hand-derived enumerated head, 150 enumerated, six generated values captured from the pre-change generator) and unchanged; a failing 30-node tree shrinks to exactly 3 valid nodes within 300 evaluations with every recorded step valid; shaped schemas report generator version shape-1, others gen-1. Honest gap: shrink_moves are valid by construction for most shapes but not all (graph node removal, linked splice, mountain top removal can break a rule); the existing loop drops those, and the tests assert most steps are valid and every valid one is smaller, not that all are. Bench inputs (sized_input) on a Shaped schema still return NotATuple; a shaped pack with a bench table is not supported yet (noted for T73).
- [x] **T73 [S] [SUPERVISED] Wiring: generator file, import, judge and MCP** (`crates/grimoire/src/meta.rs`, `generator.rs`, `crates/catalogue-cli/src/load.rs`, `sandbox_fill.rs`, `crates/judge/src/problem_store.rs`, `crates/mcp/src/tools.rs`)
  - Red: a private `generator.toml` with `[shape]` parses in grimoire and in the loader; one without it parses as today; the importer stores `{"type":"shaped",...}` in `input_schema` and never the seed; `problem_store` builds the hunt and the bench from it; `hidden_generation.generator_version` is `shape-1` for a shaped fixture pack. Confirm in `migrations/` that `input_schema` is `jsonb` and no migration is needed. If one is needed, stop and ask.
  - Verify: Rust gate; `pg_` tests against the throwaway database. Rust lesson.
  - Done 11 Dec 2026. Proven: a private generator.toml with a [shape] table parses in grimoire (Generator::from_toml) and in the importer (GeneratorFile); one without it parses and behaves as before; the importer stores {type: shaped, base, shape} in input_schema with no seed and records generator version shape-1 (gen-1 otherwise); the sandbox fill, GEN-02, the judge's problem_store (shaped schema parses, contains() enforces it, version shape-1) and the MCP tools (check_input, hunt request, shrink driver) all use Meta::effective_schema(). Migration finding: NONE needed (input_schema is jsonb, generator_version is text, no CHECK constraints). Not proven: pg_ and sbx_ tests were not run; shaped bench inputs are unsupported (blockers log); the code was written before its tests (not strict red-first); 2 pre-existing failures elsewhere are logged.
- [x] **T74 [S] Validator rules `SHP-01` to `SHP-06`** (`crates/grimoire/src/codes.rs`, `shape.rs`, `pack.rs`, tests, `packs/README.md`)
  - Red: one invented fixture pack per code (D13.6) fires exactly that code with the right pointer and no value in the message; a clean shaped fixture fires none; public-only mode skips all six with a note; `GEN-02` runs on the shaped stream.
  - Verify: Rust gate. Rust lesson.
  - Done 11 Dec 2026. Proven: SHP-01 to SHP-06 fire exactly one code each with the pointer from D13.6 on invented fixtures (unit tests in `crates/grimoire/src/shape.rs`, integration tests in `tests/shape_rules.rs`, one mutation per code in `tests/mutations.rs`); a `[shape]` table that does not parse is SHP-01 (was GEN-01; no existing test expected GEN-01 for that case, other GEN-01 cases are unchanged); messages show an index and a fixed reason, never an input; public-only mode marks `shape` skipped; with no private root SHP-06 is skipped and the report lists `shape-rotation`; a pair run reads `<private repo>/retired-values.toml`; the engine now says which definition errors name a missing or mistyped parameter (SHP-01) and which do not fit the ranges (SHP-02). Gates: fmt, clippy `-D warnings`, grimoire, engine, catalogue-cli and mcp tests, and all 205 packs validate with 0 errors. Not proven: the red-first order holds for the engine test and the 20 unit tests only; the integration and mutation tests were written after the code. One existing T73 test (`catalogue_load.rs`) used a shaped fixture whose sample and hidden case broke its own shape; I changed its inputs to follow the shape, which is exactly what SHP-03 and SHP-04 now require. Two mcp `workspace_settings.rs` tests still fail locally (they read the locally modified `.kiro/settings/mcp.json`).
  - Review fixes 11 Dec 2026 (T74b, from the PR #197 reviews; red-first, one commit per group): the shaped candidate stream now drops any fixed or random candidate the whole shaped schema refuses; `min_nodes` is enforced by `Shape::accepts` (so shrinking keeps it); builders honour `sorted` and `unique` for linked-list values, count-within lists, segment flat lists and mountains, and the definition check rejects infeasible unique declarations; segment sums and `edge_capacity` no longer overflow; `proposals` and `shrink_moves` return nothing for a start value that breaks its schema. In the validator, SHP-03/04/05 now also fire for an input that breaks a range or length rule of the base schema as well as the shape (only a wrong JSON type is left to SMP-02/KNG-02, because the shape cannot read it). `validate --private-root <repo>` feeds `retired-values.toml` to SHP-06 and exits 2 if that file cannot be read, and `scripts/pack-batch.sh` now passes it, so the batch path no longer skips the rotation rule; plain `validate <pack>` without the flag still skips SHP-06 as described above. The MCP loader refuses a `generator.toml` that does not parse instead of using the plain schema. Not changed: the follow-ups listed in the blockers log.
- [x] **T75 [S] Docs for shaped packs** (`packs/README.md`, `docs/catalogue-audit/encodings.md`, `.kiro/skills/grimoire-pack-authoring/SKILL.md`, `.kiro/pipeline/prompts/S3.md`, `S5.md`, `docs/catalogue-operations.md`)
  - The `[shape]` table with invented examples, when to opt in, the plain statement sentence for each shape, the D13.8 migration steps, and the rule that a shape needs a version bump and a rotation record. No seed and no real hidden value.
  - Verify: `scripts/pack-secret-scan.sh` on each changed file.
  - Done 11 Dec 2026. `docs/catalogue-audit/encodings.md` is new (the task named it but it did not exist): every shape kind with its invented `[shape]` table and plain statement sentence, when to opt in, and the SHP rules. `packs/README.md` has the shaped-pack section and the six code rows; `docs/catalogue-operations.md` has the rotation rule and the migration steps; the skill and the S3 and S5 prompts say to add a shape only when a task names the pack. `pack-secret-scan.sh` passed on all six files and the grimoire and catalogue-cli suites still pass. Not done: no pack uses a shape yet, so the examples are not checked against a real migration.
- [x] **T76 [SUPERVISED] Migrate the tree packs** (`ember-diameter`, `shared-ancestor`; `batch-22`)
  - `binary_tree`; `shared-ancestor` adds `node_params` and `min_nodes = 1`. Fix the unfinished second example of `ember-diameter`. Version 1 to 2.
  - Done 12 Dec 2026. Both packs are at `pack_version` 2 with a `[shape]` (`binary_tree`; `shared-ancestor` also `min_nodes = 1` and `node_params = [3, 4]`, and its schema `min_len` is now 1), a new private seed, and a `[[rotated]]` record. The three curated hidden cases that broke the shape were replaced with new hand-derived valid cases and their old hashes retired (two for `ember-diameter`, one for `shared-ancestor`). The statements are rewritten in the beginner voice; the broken-input Notes, the step limits and the `-1` output case are gone; `ember-diameter`'s second example is fixed (a four-node chain, answer 3). References are simplified and give the same answers on every valid curated input and ghost input. The `missing-node-crash` ghost needed a bad `b`, so it is replaced by `parent-not-self` (a wrong answer on valid input), and the `returns-first-arg` explanation named the wrong node (now node 4). Proven: assembled validator `--deny-warnings --private-root` 0 errors 0 warnings for both packs; references against every curated hidden case and each ghost; the four-language fixture gate (`sbx_pack_props`, `SBX_CURATED=1`) passes for both packs after I made the test draw through `meta.effective_schema()` (before, it ignored the shape, so `shared-ancestor`'s reference timed out on an invalid input). Not done: no oracle exists yet (T51); old generated hidden values were not enumerated, so only the replaced curated values are retired (the shaped stream is a new stream); `pack-hint-leak-check.py` was blocked by a hook, so the hints were checked by eye (they quote no value). Needs Brighton's approval of version 2.
- [x] **T77 [SUPERVISED] Migrate the linked-list packs** (`loop-entry`, `loop-flag`, `nth-tail`, `shared-link`, `tail-mark`; `batch-23`)
  - `linked_list` with the modes in D13.9. Version 1 to 2.
  - Done 12 Dec 2026. All five packs are at `pack_version` 2 with a `linked_list` shape (`loop-entry` and `loop-flag`: `end = "either"`; `nth-tail` and `tail-mark`: `end = "terminates"` with `values`; `shared-link`: `terminates`, `head_param = 1`, `second_head_param = 2`), no stray cells, a new private seed and a `[[rotated]]` record. Curated hidden cases that broke the shape were replaced with new hand-derived valid cases and their old hashes retired (1, 2, 2, 9 and 5 cases). One public sample of `tail-mark` had a stray cell and is replaced. Three known ghosts that sat on broken input (`nth-tail` count-only, `shared-link` same-heads and cell-pair, `tail-mark` last-index) moved to valid inputs; every incorrect program still fails on its ghost. References are simplified (no step caps) and match every curated case, ghost input and sample. Statements are rewritten in the beginner voice with the broken-input Notes removed. Proven: assembled validator `--deny-warnings --private-root` 0 errors 0 warnings for all five; four-language fixture gate (`sbx_pack_props`, `SBX_CURATED=1`) passes for all five. Not done: no oracle yet (T51); old generated hidden values are not enumerated for retirement; `pack-hint-leak-check.py` was blocked by a hook, hints were read by eye. Each pack needs Brighton's approval of version 2.
- [x] **T78 [SUPERVISED] Migrate the rotated-list packs** (`rotated-pantry`, `valley-low`; `batch-24`)
  - `rotated_sorted`; `rotated-pantry` declares `target`. Version 1 to 2.
  - Done 12 Dec 2026. Both packs are at `pack_version` 2 with a `rotated_sorted` shape (`rotated-pantry` also `target = 1`), a new private seed and a `[[rotated]]` record. Every curated hidden case, known ghost and public sample was already a valid rotation, so no hidden value was replaced and no hash is retired. References are unchanged (a halving search is correct on valid rotations; each matches all curated cases, ghost inputs and samples). Statements are rewritten in the beginner voice with a plain rotation rule. Proven: assembled validator `--deny-warnings --private-root` 0 errors 0 warnings for both; four-language fixture gate (`SBX_CURATED=1`) passes for both. Not done: no oracle yet (T51); `pack-hint-leak-check.py` was blocked by a hook. Each pack needs Brighton's approval of version 2.
- [x] **T79 [SUPERVISED] Migrate the interval and event packs** (`rush-slots`, `relay-gap`, `rate-gate`; `batch-25`)
  - `intervals` for the first two, `ordered_rows` for `rate-gate` (state the equal-tick rule). Version 1 to 2.
  - Done 12 Dec 2026. All three packs are at `pack_version` 2 (`intervals` for `rush-slots` and `relay-gap`; `ordered_rows` with `key_column = 0` for `rate-gate`), with a new private seed and a `[[rotated]]` record. Every curated hidden case, known ghost and sample was already valid under its shape, so no hidden value was replaced and no hash is retired. References are unchanged (the greedy and bucket code gives the right answer on valid input). Statements are rewritten in the beginner voice; `start <= end` and the non-decreasing tick are stated as always true; the `rate-gate` Notes state the equal-tick rule (handled in list order, no tokens added between them) and the `relay-gap` Notes state the `gap = 0` touching rule. Proven: assembled validator `--deny-warnings --private-root` 0 errors 0 warnings for all three; four-language fixture gate (`SBX_CURATED=1`) passes for all three. Not done: no oracle yet (T51); `pack-hint-leak-check.py` was blocked by a hook. Each pack needs Brighton's approval of version 2.
- [x] **T80 [SUPERVISED] Migrate the mountain, group and task packs** (`peak-torch`, `even-offering`, `lock-order`; `batch-26`)
  - `mountain` with `top_at_ends = true`, `count_within`, `segments`. Version 1 to 2.
  - Done 12 Dec 2026. All three packs are at `pack_version` 2 (`mountain` with `top_at_ends = true`, `count_within`, `segments`), with a new private seed and a `[[rotated]]` record. Every curated hidden case, known ghost and sample was already valid under its shape, so no hidden value was replaced and no hash is retired. References are unchanged (the halving, cap-search and pair-check code is correct on valid input). Statements are rewritten in the beginner voice; the `lock-order` statement now says in plain words that "before" means anywhere earlier and that a task can conflict with itself (this is what the reference does, and a hidden case already tests it). Proven: assembled validator `--deny-warnings --private-root` 0 errors 0 warnings for all three; four-language fixture gate (`SBX_CURATED=1`) passes for all three. Not done: no oracle yet (T51); `pack-hint-leak-check.py` was blocked by a hook. Each pack needs Brighton's approval of version 2.
- [x] **T81 [SUPERVISED] Migrate `chain-toll`** (`batch-27`)
  - `weighted_edges`: costs at least `1`, ends in range, one cost per edge, repeated edges kept, no self-loops. Record the verdict note from D13.9. Version 1 to 2.
  - Done 12 Dec 2026. `chain-toll` is at `pack_version` 2 with a `weighted_edges` shape (`n = 2`, `edges = 0`, `costs = 1`, no self-loops, repeated edges kept), a new private seed and a `[[rotated]]` record; the schema cost minimum is now 1. Every curated hidden case, known ghost and sample was already valid under the shape, so no hidden value was replaced and no hash is retired. The reference is simplified (no length cut, no range check; same answers on every curated case, ghost and sample). The statement and hints are rewritten in the beginner voice; the rule for `n` of `0` and `1` and for repeated roads is explicit. Verdict note (D13.9): pass to fail is not expected for solutions that are correct on positive costs; fail to pass is likely for standard shortest-path counting that the old zero-cost and out-of-range inputs used to break. Proven: assembled validator `--deny-warnings --private-root` 0 errors 0 warnings; four-language fixture gate (`SBX_CURATED=1`) passes. Not done: no oracle yet (T51); old generated hidden values not enumerated for retirement; `pack-hint-leak-check.py` is run outside Kiro. Needs Brighton's approval of version 2.
- [x] **T82 [HUMAN] Decide `ember-split`** (D13.10)
  - Done 11 Dec 2026 (Brighton, in chat, 21:51 SAST): **option B**, keep zeros and fix the reference. Expected values change on inputs that mix zeros and positive values, so T83 bumps the version, rotates the seed, retires old values and lists the pack for a re-solve notice. Recorded in `brighton-decisions.md` and the blockers log. Decision only; no pack edited.
- [x] **T83 [SUPERVISED] Migrate `ember-split`** (`batch-28`)
  - Option B (decided T82): a plain rule for zeros, an exact-count reference, an oracle by full enumeration, hand-derived mixed-zero cases. Version 1 to 2, new seed, retired values, `[[rotated]]` record, re-solve note.
  - Done 12 Dec 2026. `ember-split` is at `pack_version` 2 with a new private seed and a `[[rotated]]` record; no shape, no schema change. The reference now counts exactly (a subset-count table, so a zero doubles the count; the empty and full groups are dropped only when every mark is zero). The statement states the zero rule in plain words and the hints are rewritten. Four hand-derived mixed-zero hidden cases are added (curated count 13 to 17) and a new ghost `stops-at-zero` (the old reference's early stop; it returns `1` where the exact count is `2`). The four-language fixtures are rewritten as a full enumeration of position subsets, so they are an independent oracle. Retirement: the old generated set (the first 12 unique candidates of seed 710007) and every old curated case give the same answer under the new reference, so no old stored value changed and no hash is retired; the new seed and the rotation record carry the rotation. Re-solve notice list: `ember-split` (expected values change on inputs that mix zeros and positive values; a solution that matched the old reference can now fail). Proven: new reference equals brute-force enumeration on 1501 inputs up to length 10 (zeros included) and on all curated cases; assembled validator `--deny-warnings --private-root` 0 errors 0 warnings; SBX-03 on all four ghosts in the rootless sandbox (each program fails on its ghost, the reference does not); four-language fixture gate (`SBX_CURATED=1`) passes. Not done: the catalogue sandbox fill needs the database, so SBX-02 on the generated set is covered by the fixture gate only; `pack-hint-leak-check.py` is run outside Kiro. Needs Brighton's approval of version 2.
- [x] **T84 [SUPERVISED] Lower the input limit for `rune-gap` and `summon-rite`** (`batch-29`)
  - Decided 11 Dec 2026 (Brighton): lower the limit so that no existing verdict changes. In the sandbox, time the current reference and a plain brute-force solution at the largest length and pick the largest length where both finish inside `limits.time_ms` (the design pass suggested about 20). Write it into the schema, the Constraints and the tracker. Add one hand-derived largest-size hidden case to each. SBX-02 on the generated set, SBX-03 on every ghost, the four-language fixture gate. The D13.11 bounded references are optional, not required; use one only if it simplifies the reference without changing any answer. No shape. Version 1 to 2.
  - Done 12 Dec 2026. `rune-gap` and `summon-rite` are at `pack_version` 2 with the input limit lowered from 30 to 20 values (schema, Constraints and tracker); no shape. Timed in the rootless sandbox on the worst inputs (all zeros for `rune-gap`; all marks `20` with target `1` for `summon-rite`): the current references take about 0.13 s and 0.16 s at 20 values and 0.56 s and 0.60 s at 22; a plain bit-mask brute force takes about 1.2 s at 20 and over 2 s at 21 or more; the references pass 2 s only at 24 (2.3 s). So 20 is the largest length where both finish inside `limits.time_ms` (2000). No existing verdict changes: the reference code is unchanged (the D13.11 bounded methods are not used), every valid input of 20 values or fewer keeps its expected value, and inputs of 21 to 30 values are no longer tested. One hand-derived largest-size hidden case is added to each (`rune-gap`: 20 zero runes, cap 60, answer 2 to the power 20; `summon-rite`: twenty marks of 20, target 1, answer 0). The seed is unchanged (no value was retired, the stream changes with the schema, no rotation record). Statements and hints are rewritten in the beginner voice. Proven: assembled validator `--deny-warnings --private-root` 0 errors 0 warnings for both; SBX-03 on all six ghosts in the sandbox (each program fails on its ghost, the references do not); four-language fixture gate (`SBX_CURATED=1`, includes the new largest-size cases) passes. Not done: the catalogue sandbox fill needs the database, so SBX-02 on the generated set is covered by the fixture gate only; no oracle yet (T51); `pack-hint-leak-check.py` is run outside Kiro. Each pack needs Brighton's approval of version 2. Verdict-change packs per CQO-65: none for these two.
- [ ] **T85 [S] [SUPERVISED] Unstick `diagonal-total` and `longest-run-length`** (`docs/catalogue-audit/tracker.toml`, both packs; `batch-30`)
  - First correct the two tracker rows: the published versions 6 and 7 are approved and consistent (D13.12), and the block is only the editorial update. Then apply the editorial rewrite, bump to 7 and 8, add a `[[rotated]]` record for each new version (the `count-pairs` precedent), and run the fill to show there is no `retired_hidden_value` or `rotation_missing`. No hidden case changes. If the fill still refuses, stop and log the code only.
- [ ] **T86 [SUPERVISED] Opt in the five corrected tree packs** (`canopy-height`, `glow-sum`, `leaf-lanterns`, `lone-branches`, `mirror-bough`; `batch-31`)
  - D13.13. Version 2 to 3. `mirror-bough` loses its seven-step method and its step limit. End with a list (slugs only) of other corrected packs whose Notes describe broken input, as candidates for Brighton.
- [ ] **T87 [S] Independent re-review of every migrated pack** (`.kiro/skills/pack-review`, `scripts/pack-review-digest.sh`)
  - A fresh read-only reviewer session per pack on the new hash, and a second independent session for each (all are behavioural, CQO-38). Stamp `review` reports only for packs that pass the gate.
- [ ] **T88 [S] Dry runs** (`docs/catalogue-audit/shape-migration.md`)
  - Assembled validation over all 205 packs with zero errors; the sandbox fill for every migrated pack; the catalogue importer in dry-run mode, where every migrated pack shows only `approval_mismatch` and every other pack shows no change. Update `docs/catalogue-audit/SUMMARY.md` and the T64 compatibility report (verdict-change packs: `rune-gap`, `summon-rite`, and `ember-split` under option B). Counts and slugs only.
- [ ] **T89 [HUMAN] [GATE] Deploy, re-approve and import**
  - First the judge and importer with `Shaped` support are deployed, and the deployed version is checked. Then Brighton re-approves `batch-22` to `batch-31` with his batch approval script and imports. Agents never write approval records and never import.
