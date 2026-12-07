# Design: catalogue-quality-overhaul

Status: draft for gate CQO-W0. Companion to `requirements.md` (CQO-1 to CQO-50).

## Findings that shape the design

Measured on 6 Dec 2026 with `scripts/pack-audit.py` (public tree at `1069b356`, private `origin/main` at `6ca2875`):

| Fact | Evidence | Consequence |
|---|---|---|
| 205 published packs, 205 private halves on `origin/main`. The local private checkout is stale (5 packs, on a feature branch). | `ls-tree` count | The audit reads `origin/main` by `git show`. Operators must `git fetch` first. |
| Every parameter is one of `int`, `str`, `list[int]`, `list[list[int]]`. Return is `int` (188), `list[int]` (16) or `str` (1). Schema types are only `int`, `int_array`, `matrix`, `string`. | schema vocabulary probe | Graphs, trees, linked lists, intervals and records are parallel integer arrays. Their encoding must be written out in the statement, because nothing else defines it. |
| `HID-01` to `HID-04` appear in specs but in no code. | grep | Hidden cases outside the schema (4 packs) and equal to samples (20 packs) were never caught. |
| Statement checks are: first line, five headings, 8000 characters, no HTML tag. | `statement.rs` | A statement that parses can still be wrong or unclear. |
| CI validates `--public` only. | `ci.yml:125` | The private half is never checked in CI. |
| The page repeats the title, and drops each `## Examples` explanation when samples exist. | `SpellTab.svelte`, `spell-view.ts`, `api/types.ts` (`examples` has `input` and `expected` only) | Explanations written in Markdown never reach learners. |
| The hash covers both trees except the approval record. A published pack needs an approval naming the hash. The importer refuses a changed hash without a bumped `pack_version`. | `pack-assemble.sh`, `approval.rs`, problem-catalogue D11, D19 | Every pack edit invalidates its approval. Re-approval is a human gate for all 205. |
| `.kiro/skills/grimoire-pack-authoring/SKILL.md` says "Keep it short" and S2 says "Short sentences". | read | Compression is built into the instructions. |

## Decisions

### D1. Extend the existing pipeline. Add one stage, one record and a set of checks.

No new authoring system. The existing stages S0 to S13, the author and reviewer roles, `pack-batch.sh` and the human gate stay. Changes:

- **S1b design record** (new, after the originality guard): `design.md` in the private tree. See D4.
- **S2 statement prompt** rewritten for statement format v2 (D3) and "complete first, then concise".
- **S9 static check** gains the new deterministic codes (D8).
- **S10 and S11** gain the independent-oracle run (D9).
- **S12 review** uses the extended checklist and gates (D10).

### D2. Fix the page before touching any pack.

Two page defects need no pack change and remove most of the visible repetition immediately:

1. `spell-view.ts` drops a leading statement heading equal to the problem title (a `dedupeStatement` flag `title`).
2. Samples carry an optional `explanation`. Path: `meta.toml [[samples]] explanation` → grimoire parse → importer → `problem_versions.examples` JSON → API `examples[].explanation` → `parseSample` → `SpellTab`. Old rows have no explanation and render as before. The statement's `## Examples` section is then no longer the source for examples (D3).

The `constraints` list already comes from the `## Constraints` bullets (`crates/judge/src/catalogue/statement.rs`), and the page removes the statement's own section. That stays: it is already one source.

### D3. Statement format v2

```
# Title                      (must equal meta.title; the page removes it, the repo keeps it for readers of the raw file)
> subtitle line optional      (meta.subtitle is the source; the statement does not repeat it)

## Task                       scenario in 1 to 3 sentences, then the exact job in plain terms
## Input                      one bullet per parameter: `name` (type): meaning, element meaning, range, length, relations
## Output                     exact return value, ordering, ties, empty and impossible cases, sentinels, base, rounding
## Notes                      optional: rules that do not fit above (definitions, encodings, tie rules, misconceptions)
## Examples                   kept in the file for raw readers; the page renders [[samples]] instead
## Constraints                bullets; first bullet gives sizes; every number matches the schema
```

- `## Notes` is new and optional. The validator accepts the five headings with an optional `Notes` between `Output` and `Examples`. Existing statements stay valid (backward compatible).
- `## Examples` bullets use the pattern `` `fn(a, b)` returns `x` `` followed by an optional explanation after a dash. The audit parser reads this shape, and a new check (EX-SAMPLE) requires each bullet's call to equal an authored sample.
- `meta.toml` gains optional `subtitle` (3 to 60 characters, no HTML) and optional `explanation` per sample (1 to 240 characters). Both are public.
- Parameter bullets use this shape: `` - `blocks` (list of integers): capacity of each memory block, in order. `0 <= blocks[i] <= 60`. May be empty. ``
- Encodings are defined where used. Three shared snippets live in `docs/catalogue-audit/encodings.md` for authors to adapt, never to paste unseen: array-encoded binary tree, linked list as next-index array, edge list as parallel arrays. Each states the index base, the "no child" value, whether unreachable cells exist and whether cycles are excluded.

### D4. Design record (stage S1b)

Private file `packs/<slug>/design.md`. Keys, all required:

```
objective, audience, concepts[], scenario, contract{function, params[], returns, edge_cases[], sentinels},
constraints{sizes, ranges, js_safe: bool}, difficulty{level, rubric_reasoning}, reasoning, reference_complexity,
distinct_from[{slug, difference}], beginner_mistakes[]
```

The validator checks the keys and that `distinct_from` names existing slugs. It does not judge the content. The reviewer does. The record is private because `reasoning` can describe the solution. It is part of the content hash (the assemble script already hashes every private file except the approval record).

### D5. Difficulty rubric

Applied to the pack's actual constraints, recorded in the tracker as `difficulty_reasoning`.

| Level | Test |
|---|---|
| easy | One pass, counting, simple arithmetic or a direct simulation. A basic loop with the stated rule solves it. No data structure beyond an array, string, dictionary or set. |
| medium | Needs a standard technique chosen by the learner: sorting with a key, two pointers, prefix sums, stack or queue, heap, BFS or DFS, binary search, simple dynamic programming, or a simulation with several interacting rules. Edge cases change the result. |
| hard | Needs a non-obvious insight or several techniques together, or a proof-like argument for correctness. Naive solutions pass samples but fail the stated limits or hidden cases. |

Rules: an advanced topic with inputs small enough for brute force is capped at `medium` (and usually `easy`). A pack is not `medium` only because it uses nested loops. When the constraints let a naive method pass, the tracker records that and the pack's `complexity_note` says what the reference achieves.

### D6. Taxonomy

Rules for tags: one `track` (where the learner starts), one to five `concepts` (what the task is, not how to solve it), `edge-cases` only when a hidden case depends on a rule the statement defines (it is currently on 178 of 205 packs, which makes it useless for discovery). Never tag the solution technique of a pack whose difficulty is finding it.

Taxonomy changes (backward compatible):

- Split `systems` ("Operating Systems and Concurrency", 20 packs) into `memory-management`, `scheduling`, `caching` (existing), `concurrency`. `alloc-rite` is memory management and simulation, not concurrency.
- Keep `systems` as a retired alias that maps to its replacements, so existing filters and bookmarks keep working (CQO-44). The importer already reads `packs/catalogue.toml`; the alias is a `[[retired_concepts]]` table: `slug`, `replaced_by[]`.
- Review `edge-cases`, `counting`, `arrays` as catch-alls during the per-pack pass. They remain valid. Packs lose them when they do not describe the task.

The catalogue file change is a content change to `packs/catalogue.toml`, covered by its own hash check in the importer.

### D7. Contract checks that need a human

These cannot be proven by a script and stay with the reviewer: whether an explanation is clear, whether an example teaches the right thing, whether a title or subtitle gives the answer away, and whether a pack is educationally distinct. The validator only flags candidates.

### D8. New deterministic codes (grimoire)

All are errors unless marked. Codes are added to `codes.rs` with tests first (TDD).

| Code | Checks |
|---|---|
| `HID-01` | Each hidden case input conforms to the input schema (needs the private half). |
| `HID-02` | No hidden case equals a sample, a ghost input in `[[ghost]]`, or another hidden case. |
| `HID-03` | No hidden or ghost value hashes to a retired value (already specified; implemented here). |
| `HID-04` | At least 8 cases; each has a `why` of 1 to 120 characters; each expected value has the right type for `returns`. |
| `STM-03` | Each `## Examples` bullet that has the call shape names the pack's function with the right argument count, and equals an authored sample (input and expected). |
| `STM-04` | Each parameter appears in `## Input` as a `` `name` `` bullet. |
| `STM-05` | No escaped backtick (`` \` ``) and no unbalanced backtick per line. |
| `STM-06` | Every number in `## Input` and `## Constraints` that is 2 or more appears in the schema, and every schema bound appears in the statement. (A bound written as `2^k` or `10^k` is evaluated.) |
| `STM-07` | "whole number" does not appear when the schema allows a negative value. |
| `STM-08` (warning) | Themed wording appears anywhere in the contract text: Task (the scenario paragraph included, no exemption), Input, Output, Notes and Constraints. The `# Title` line and text inside backticks (function and parameter names, which are part of the signature and cannot be renamed) are not scanned, so a themed title or name is allowed; a themed word kept elsewhere must be explained in plain terms, and the reviewer judges that. The list (marks, runes, rites, wards, boughs, arcs, folios, tallies, favours, grilles, vault, petitioners, sigils, embers, lanterns, and similar) is data in `packs/style.toml`, with an allow-list for words that are real technical terms in context. Brighton, 7 Dec 2026 22:15. |
| `STM-09` (warning) | The contract text is under a floor of 60 words, or any sentence is over 40 words. |
| `STM-10` | A `## Notes` section, if present, comes between `Output` and `Examples` and is not empty. |
| `MET-10` | `subtitle`, if present, is 3 to 60 characters, plain text, and not equal to the title. |
| `MET-11` | A schema bound outside the JavaScript safe integer range (±(2^53 − 1)) is an error. A bound over 2^31 − 1 on a pack tagged `bits` is an error unless the statement says it uses a documented 64-bit rule (none do today). |
| `MET-12` | An integer-array or string schema whose `max_len` times the maximum absolute element can exceed 2^53 − 1 when the pack's `complexity_note` or statement says "sum", "product" or "total". Warning only, a prompt to check the accumulator. |
| `TAX-01` | `track` and each concept exist in `packs/catalogue.toml` and are not retired. |
| `DES-01` | The private design record exists for a new or changed pack, has every key, and `distinct_from` names existing slugs. |
| `DUP-01` (warning) | Another pack has the same normalised contract (same parameter types, return type and schema bounds) and an overlapping concept set. The warning names the other slug. Review decides. |
| `EXP-01` | Every `explanation` is 1 to 240 characters and contains no raw HTML. |

`STM-08`, `STM-09`, `MET-12` and `DUP-01` are warnings so a human can accept them. CI already runs with `--deny-warnings`, so a warning that a reviewer has accepted needs somewhere to be recorded. Open question Q4 asks Brighton to choose between an allow file and keeping these four out of CI. Until he answers, the new warnings are reported by `scripts/pack-audit.py` and are not added to the CI command.

Rust modules: `statement.rs` (STM-03 to STM-10), `hidden.rs` (HID-01 to HID-04), `meta.rs` (MET-10 to MET-12, TAX-01), `contract.rs` (new, DUP-01 and the normalised contract), `design.rs` (new, DES-01). The existing public-only mode skips the checks that need private data (HID-*, DES-01) with a note, as it does for `REF-01` today.

### D9. Independent verification in the sandbox

For each pack, in the sandbox only:

1. Reference vs authored samples (SBX-01), vs hidden cases (SBX-09). Already specified.
2. **Oracle check** (new, `ORC-01`): a second implementation per pack, written for verification only, in the private tree as `oracle/solution.py` (excluded from imports). It is a brute-force or direct-from-definition version, not a copy of the reference. The runner compares reference and oracle on the samples, every hidden case and N generated inputs (N = 300, within the sandbox wall-time cap). A disagreement is a defect until a human decides which side is wrong.
3. **Property checks** where the contract gives one (for example the answer never exceeds the input length, the answer of a sorted copy equals the answer of the original for order-free packs). Properties live in the oracle file as `check_properties(inp, out)`.
4. Hidden expected values for **changed or new** hidden cases are derived by hand and recorded in `why`. Values are never regenerated from the reference.

The oracle is never imported and never shipped. `pack-assemble.sh` already hashes every private file, so it enters the content hash. Whether its presence needs an allow-list entry in the importer is a task item (T27).

### D10. Review standard

`reviewer.md` gains these categories, each scored 1 to 5 with a file pointer:

- First-read comprehension (does a first-time reader know the job without guessing?).
- Contract completeness (every parameter, edge case, sentinel and tie).
- Cross-language fit (ranges, bit width, nested arrays).
- Taxonomy and difficulty fit.
- Distinctness (against `DUP-01` candidates).
- Rendering (the Markdown shows correctly; examples and constraints appear once).
- Privacy.

Gate (CQO-38): correctness 5; clarity 4 or more; contract completeness 4 or more; privacy pass; no `blocker`; no open `major`; every other category 3 or more; mean 4 or more. A major correction (any behavioural change) needs a second reviewer session, run with a different prompt order and no sight of the first review.

### D11. Behavioural change handling

- A behavioural change creates a new `pack_version`. The importer writes a new version row; old rows, submissions and results are untouched (problem-catalogue D11, CAT-I9).
- Publication of the new version waits for approval (D19). Until then the old version stays published. This is the protection for solved status, history and bookmarks.
- **Decided by Brighton, 7 Dec 2026:** a new version cleans up language and keeps behaviour. A pack whose behaviour is already wrong gets a corrected new `pack_version` on the **same slug**, and that version replaces the wrong one. There are no replacement slugs and no `superseded` tag.
- The dashboard counts solved problems by slug and version today. Whether a replaced pack keeps earlier solves is open (blockers log Q9). It does not block edits. The compatibility report (T64) lists every pack where it matters.

### D12. Order of work

1. Page fix (D2): no content change, safe, shows value at once.
2. Validator (D8) with tests, then run it against all 205 packs to produce the full, deterministic defect list.
3. Existing packs in batches of 10, easiest contracts first, highest defect count first within a batch.
4. Authoring pipeline (D1, D4, D9, D10), then use it on any replacement pack.
5. Whole-catalogue verification, independent review, documentation.

Pack changes wait for Q1 (branch) and Q2 (approval flow for 205 hashes).

## Risks

| Risk | Mitigation |
|---|---|
| Re-approval of 205 packs is too much for one person in one sitting. | Batch digests (`pack-review-digest.sh`) per 10 packs. Approvals can trail. The old versions remain published. |
| Tightening validators breaks CI for packs still being fixed. | New codes land as warnings, then become errors batch by batch (Q4). |
| The reference is wrong and the statement is right. | CQO-20 and the oracle check. Both sides can be wrong. |
| Rewriting wording changes meaning. | A wording-only change must not alter any sample, hidden case or reference. The classification (editorial) is checked: the sandbox reports must be byte-identical before and after. |
| The audit script is itself a heuristic. | Its output is triage. Only the reviewer sets `review_status`. |
| Hidden values leak through tracker or reports. | CQO-1. The tracker has counts and pointers. A secret-scan runs on every report (`scripts/pack-secret-scan.sh`). |

## Open questions for Brighton

- **Q1 Branch.** The checkout is on `main`. `branch-policy` forbids creating a branch, and fixes three implementation branches that do not fit this work. Which branch should hold (a) the public changes and (b) the private pack changes? Until answered, nothing is committed.
- **Q2 Approval flow.** Editing any pack invalidates its approval. Should agents prepare the batch digest and wait for Brighton to write `approval.toml` for each batch, or is there a different approved route?
- **Q3 Sandbox approval.** Oracle runs need the rootless sandbox daemon (cpuset and io delegation). Is the daemon ready, and may the agent run `--sandbox` per batch?
- **Q4 Warnings in CI.** `--deny-warnings` is on. Do new warnings fail CI, or does a reviewed allow file exist?
- **Q5 Subtitle in the list view.** Should the subtitle show in the catalogue list and cards, or only on the problem page?
- **Q6 Solved status across versions.** Keep solved, or reset for behavioural changes? And use a new slug for large redesigns?
- **Q7 Vault.** `brighton-hq` notes are dated 14 Nov and describe the repo as a skeleton. Agents cannot edit canonical notes. Propose an update via `05-Operations/Agent-Proposals/`?
