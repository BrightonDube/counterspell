# Design: catalogue-quality-overhaul

Status: D1 to D12 approved at gate CQO-W0 (7 Dec 2026). D13 (valid-shape generator, option A) added 11 Dec 2026. Companion to `requirements.md` (CQO-1 to CQO-66).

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

---

## D13. Delta, 11 Dec 2026: the valid-shape generator (option A)

Covers CQO-51 to CQO-66. Tasks T67 to T89.

### D13.1 The problem in one paragraph

Today a pack's hidden set is its curated cases (`hidden.toml`) plus `hidden_count` generated inputs. The generated inputs come from `CandidateStream` in `crates/engine/src/generate.rs`: first a tiny enumeration that does not depend on the seed, then seeded random values from `generate_value`. Each list in a tuple is drawn on its own from its schema. So three lists meant to form a tree usually do not, a "rotated sorted" list is usually just distinct numbers, and the two ends of an interval are drawn apart. The same stream feeds the import fill (`crates/grimoire/src/sandbox.rs`, used by `crates/catalogue-cli/src/sandbox_fill.rs`), the validator's `GEN-02` check (`crates/grimoire/src/generator.rs`), the judge's ghost hunt (`crates/engine/src/hunt.rs`, schema from `problem_versions.input_schema` through `crates/judge/src/problem_store.rs`) and the benchmark. Shrinking (`crates/engine/src/shrink.rs`) keeps a step only if `Schema::contains` accepts it. Packs whose reference had to answer broken inputs got Notes with step limits and visiting orders, or were blocked (21 packs).

Option A: a pack may declare a shape. Then every one of those paths makes and accepts only inputs that follow it.

### D13.2 Where it lives

- **Engine (`counterspell-engine`).** A new module `crates/engine/src/shape/` with one file per shape family (`tree.rs`, `graph.rs`, `linked.rs`, `sequence.rs` for rotated, mountain, intervals, events, counts and segments). It holds:
  - `Shape`, a serde enum for the declaration (D13.3);
  - `Shape::check_definition(&Schema)`, which says whether the declaration fits the schema;
  - `Shape::accepts(&Value)`, the shape check;
  - `Shape::build(&Schema, &mut SplitMix64, cap)`, the builder for one random valid input;
  - `Shape::edge_inputs(&Schema)`, the fixed list of small and extreme inputs (CQO-56);
  - `Shape::shrink_moves(&Value)`, smaller inputs that still follow the shape (CQO-59).
- **Schema.** `Schema` gains one variant, `Shaped { base: Box<Schema>, shape: Shape }`, stored as JSON `{"type": "shaped", "base": {...}, "shape": {...}}`. `contains` on it means "the base accepts it and `shape.accepts` it". Because every path above already calls `contains` or builds a `CandidateStream` from a `Schema`, this one variant makes the hunt, shrink, fill, `GEN-02` and the benchmark all respect the shape. Old schemas parse exactly as before (CQO-51).
- **Stream.** `CandidateStream::new` with a `Shaped` schema uses `edge_inputs` in place of the odometer enumeration, then `build` in place of `generate_value`. Everything else (known ghosts first, then samples, de-duplication, the duplicate stop, the growing length cap, `timeout_target`) stays. The unshaped path is not touched.
- **Generator version.** Shaped packs record generator version `shape-1` in `hidden_generation.generator_version`. Unshaped packs keep `gen-1` (`crates/engine/src/lib.rs`). A later change to any builder bumps `shape-1` to `shape-2`.
- **Declaration file.** The `[shape]` table goes in the private `generator.toml`, next to `seed` and `hidden_count` (Brighton's brief). `GeneratorFile` in `crates/catalogue-cli/src/load.rs` and `Generator` in `crates/grimoire/src/meta.rs` use `deny_unknown_fields`, so both gain an optional `shape` field.
- **Import.** When a pack has a shape, the importer stores `Shaped { base: meta.input_schema, shape }` in `problem_versions.input_schema`. That column is already `jsonb`, so no migration is needed (confirm in T73). The seed is never stored there.
- **MCP.** `find_ghost_input` and `shrink_input` in `crates/mcp/` build the same `Shaped` schema from the pack folders.

Why not put the shape in the public `meta.toml`? The shape is not secret: the statement will say it in words. But the brief puts it in `generator.toml`, and that keeps every generator setting in one private file. The cost: public-only CI (`--public`) cannot run `SHP-03` (samples follow the shape). The assembled-pack validation in every batch gate runs it. If Brighton later prefers the public file, the declaration moves without changing its format.

### D13.3 Declaration format

Parameters are named by position in the tuple (`0` is the first parameter), the same order as `[[params]]`. The schema still sets every length and value range. The shape adds only structure. Every example below uses invented numbers and no seed.

Binary tree (`ember-diameter`; `shared-ancestor` adds the two node parameters):

```toml
[shape]
kind = "binary_tree"
vals = 0
left = 1
right = 2
min_nodes = 0          # optional; default is the schema's min_len
node_params = [3, 4]   # optional; integer parameters that are always a node index of the tree
```

Rooted tree as a parent list:

```toml
[shape]
kind = "rooted_tree"
parent = 0             # parent[0] = -1; every other parent chain reaches 0
```

Simple undirected graph and DAG:

```toml
[shape]
kind = "simple_graph"  # or "dag"
n = 2                  # the node-count parameter
edges = 0              # a two-column matrix parameter
connected = false      # optional; true asks for one connected graph when n >= 1
```

Edge list with positive costs (`chain-toll`):

```toml
[shape]
kind = "weighted_edges"
n = 2
edges = 0
costs = 1              # same length as edges; every cost >= 1 (and inside the schema range)
self_loops = false
parallel = true        # repeated edges allowed, each with its own cost
```

Rotated sorted distinct list (`rotated-pantry`, `valley-low`):

```toml
[shape]
kind = "rotated_sorted"
list = 0
target = 1             # optional; an integer parameter drawn half from the list, half absent
```

Interval list (`rush-slots`, `relay-gap`):

```toml
[shape]
kind = "intervals"
rows = 0               # each row [start, end] with start <= end
```

Linked list (`loop-entry`, `loop-flag`, `nth-tail`, `tail-mark`, `shared-link`):

```toml
[shape]
kind = "linked_list"
next = 1
values = 0             # optional; a list of the same length
head = 0               # a fixed index, or a parameter number with head_param
end = "terminates"     # "terminates", "one_cycle" or "either"
stray_cells = false    # false: every cell is on the walk (or the second walk)
second_head_param = 2  # optional; shared-link only. Both walks end; they may join and share a tail
```

Mountain list (`peak-torch`):

```toml
[shape]
kind = "mountain"
list = 0
top_at_ends = true     # true lets the top be the first or last position (one side empty)
```

Ordered event list (`rate-gate`):

```toml
[shape]
kind = "ordered_rows"
rows = 0
key_column = 0         # this column never decreases from one row to the next
```

Count limited by a list's length (`even-offering`):

```toml
[shape]
kind = "count_within"
list = 0
count = 1              # 1 <= count <= len(list)
```

Segmented list (`lock-order`):

```toml
[shape]
kind = "segments"
lengths = 1            # each length inside that parameter's schema range
flat = 0               # len(flat) == sum(lengths), and still inside flat's max_len
```

A pack can declare only one `[shape]` table. None of the 21 blocked packs needs two.

### D13.4 Valid by construction, and still varied

Each builder draws only from the pack's `SplitMix64`, in a fixed order, so the result is reproducible (CQO-54). The length cap grows with the draw count, as it does today, so early inputs are small.

| Shape | How the builder makes it | Where the variety comes from |
|---|---|---|
| `binary_tree` | Pick a node count inside the schema. Node `0` is the root. For each next node, pick a parent among the nodes placed so far that still has a free child slot, and pick which slot. Then shuffle the indexes of every node except `0` and rewrite the links. Values come from the `vals` range. | Parent choice, left or right, the shuffle, the values. A mode draw (random, left chain, right chain, zigzag, full) runs first. |
| `rooted_tree` | Same, with no two-child limit, written as a parent list. | Parent choice, shuffle, star and chain modes. |
| `simple_graph` | Pick `n`, then pick distinct unordered pairs without repeats until the edge count (inside the row range) is reached. For `connected`, first build a random tree on all nodes. | `n`, edge count, which pairs, node shuffle. |
| `dag` | Pick a hidden random order of the nodes; every edge goes from earlier to later in that order. | Order, edge count, pairs. |
| `weighted_edges` | As `simple_graph` (with the declared loop and repeat rules), then one cost per edge from `max(1, schema min)` to the schema max. | Costs, repeats, ties between costs (small cost ranges on purpose some of the time). |
| `rotated_sorted` | Draw distinct values, sort them, rotate by a random amount from `0` to length minus one. | Values, rotation amount, target present or absent. |
| `intervals` | For each row, draw two values and put the smaller first. | Values, equal starts and ends, nested and touching rows. |
| `linked_list` | Pick the cells on the walk and their order. For `terminates`, the last cell links to `-1`. For `one_cycle`, the last cell links back to a random earlier cell on the walk (itself allowed). For a second head, build a second walk that ends at `-1` or joins the first walk's tail. | Walk order, cycle start, join point, values. |
| `mountain` | Pick the top position, then strictly rising values before it and strictly falling values after it, inside the schema range. A length that cannot fit the range is not drawn. | Top position, step sizes. |
| `ordered_rows` | Draw the rows, then sort them by the key column (ties keep draw order). | Values, ties in the key column. |
| `count_within` | Draw the list, then a count from `1` to its length (and inside the count's schema range). | List, count. |
| `segments` | Draw segment lengths until their sum would pass the flat list's `max_len`, then draw the flat list with that exact length. | Number of segments, lengths, values. |

`edge_inputs` gives, for each shape, the size `0` input when the schema allows it, the size `1` input, then the extreme shapes named in CQO-56 at a small size. These replace the seed-free enumeration for shaped packs. As today, after a rotation record the fill skips this seed-free prefix and draws the generated cases from the seeded tail only.

### D13.5 Seeds and reproducibility

- One seed per pack version, in the private `generator.toml`. Migration gives each pack a new seed (CQO-61). It is chosen by the operator and never printed, logged or committed to the public repo.
- The hidden set is made at import (the fill). The same pack files give the same hidden set on every run.
- The ghost hunt seed stays `hash(problem, code_sha256, lang, engine_version)`. It now draws from the shaped stream, so ghosts are valid inputs.
- Engine tests check, for each shape: the same seed gives the same first 50 inputs; two seeds give different streams; 2000 inputs over random seeds all pass `contains`; the first inputs include sizes `0` and `1` where allowed; `shrink_moves` never returns an invalid input and each one is smaller by the size measure.

### D13.6 Validator codes

New codes in `crates/grimoire/src/codes.rs` (module `crates/grimoire/src/shape.rs`), added to `ALL` and the uniqueness test. All are errors. All need the private half, so public-only mode skips them with a note, as it does for `REF-01`.

| Code | Fails when | Pointer |
|---|---|---|
| `SHP-01` | The `[shape]` table does not parse, names an unknown kind, names a parameter number that does not exist, or names a parameter of the wrong type (for example `vals` on an `int`). | `generator.toml` `/shape/<field>` |
| `SHP-02` | The shape cannot fit the schema: `Shape::check_definition` refuses (for example child indexes cannot reach the last node, a cost range with max below `1`, a mountain longer than the value range allows, a `count_within` range that excludes `1`). | `generator.toml` `/shape` |
| `SHP-03` | A public sample input does not follow the shape. | `meta.toml` `/samples/<i>/input` |
| `SHP-04` | A curated hidden case input does not follow the shape. The message names the index only, never the value. | `hidden.toml` `/case/<i>/input` |
| `SHP-05` | A known-ghost input does not follow the shape. | `known_ghosts.toml` `/ghost/<i>/input` |
| `SHP-06` | The pack has a shape but `retired-values.toml` has no `[[rotated]]` record for this slug and `pack_version`. This makes "shape on, same version, old seed" impossible to import by accident (CQO-61). | `generator.toml` `/shape` |

`GEN-02` stays and already runs on the `Shaped` schema, so "the first 200 inputs are valid and distinct" covers the builders too. Fixture tests for each code use invented packs.

### D13.7 Ghosts, incorrect programs and fixtures

- Known ghosts are tried first in the hunt, and `CandidateStream::new` skips any that fail `contains`. A ghost on a broken input would be skipped silently, so `SHP-05` makes it a validator error instead.
- An `incorrect/` program whose only failure was on broken input no longer teaches anything. Replace it with a realistic beginner mistake on valid input (CQO-28), with a new hand-checked ghost and explanation (`KNG-04` wording rules apply).
- `fixtures/` (the four-language outputs that `sbx_pack_props` checks) are recorded from samples and generated inputs, so they are recorded again after the seed changes.
- Bench inputs come from the same stream, so they are valid too. A shaped pack with a `bench` table must still reach its large sizes; `T69` to `T71` test that each builder can fill a declared bench size.

### D13.8 Steps for each migrated pack

Done in the pack's group task (T76 to T86), one pack at a time, private and public commits by path:

1. **Tracker first.** Record the plan: shape, contract change, class `behavioural`, expected verdict effect.
2. **Shape.** Add `[shape]` and a new seed to the private `generator.toml`. Check `SHP-01`, `SHP-02`.
3. **Statement.** Rewrite `problem.md` in the beginner voice (7 Dec 22:15 decision). Say the input is always valid, in plain words. Remove broken-input Notes, step limits, visiting orders and "a missing entry means..." rules. Put the size limits in Constraints so they match the schema (`STM-06`).
4. **Samples.** Every sample follows the shape (`SHP-03`), with a one-line plain `explanation`. Fix any wrong example (for example `ember-diameter`'s unfinished second example).
5. **Reference.** Simplify where the old code only handled broken input. Its answers on valid inputs must not change, unless they were wrong (CQO-20).
6. **Oracle.** Write or update `oracle/solution.py` from the definition (D9) and compare it with the reference on samples, curated cases and 300 shaped inputs in the sandbox.
7. **Hidden refresh.** Replace every curated case that breaks the shape, and any case equal to a sample, with a new hand-derived valid case. Keep the count. Expected values are worked out by hand and only confirmed in the sandbox.
8. **Retirement.** Add the old values' hashes to `retired-values.toml` and a `[[rotated]]` record for the new version (`SHP-06`).
9. **Ghosts.** Fix or replace ghosts and `incorrect/` programs (D13.7).
10. **Hints.** Remove rungs about broken input. Run `scripts/pack-hint-leak-check.py`.
11. **Version.** Bump `pack_version` by one from the version now in production.
12. **Gates.** Assembled validation with `--deny-warnings`, the sandbox fill, the four-language fixture gate with `SBX_CURATED=1`, `pack-secret-scan.sh`, then `pack-report-stamp.sh` for `validator` and `sandbox` (and `oracle` once T51 exists).
13. **Re-review.** A separate read-only `pack-review` session on the new hash (T87). A behavioural change gets the second independent review (CQO-38).
14. **Re-approval and import.** Brighton runs `scripts/pack-approve-batch.sh` for the batch and imports (T89). Agents never write approval records or import.

The judge and importer that understand `Shaped` must be deployed before any shaped pack is imported. The judge must not read a `shaped` schema it cannot parse (T89 checks the order).

### D13.9 The 21 blocked packs

"Verdict change" means: could a solution that the old version accepted be judged differently by the new version? Stored results are never re-judged (CQO-43). For every generator-fixed pack, a solution that is correct on valid inputs still passes. The usual effect is the other way: solutions that followed the written contract but failed on broken generated inputs now pass.

| Pack | Current blocker (tracker) | Proposed fix | Shape | Contract and statement change | Verdict change | Task |
|---|---|---|---|---|---|---|
| `ember-diameter` | Generated hidden cases are not valid trees; reference behaviour on them has no short rule. | Confirmed. Opt in. Also fix the wrong, unfinished second example. | `binary_tree` | "The lists always form one binary tree rooted at `0`." Remove unreached-cell and bad-index rules and "never loops back". | Pass to fail: no for correct solutions. Fail to pass: likely. | T76 |
| `shared-ancestor` | Same as ember-diameter; answer on loops depends on step limits `4n+8` and `n+4`. | Confirmed. Opt in; `a` and `b` are always nodes of the tree, so the "`-1` when not a node" rule goes and `min_nodes = 1`. | `binary_tree` with `node_params` | Tree always valid; `a` and `b` always node indexes. Remove `-1` output case. | Pass to fail: no. A solution that returned `-1` for bad `a`/`b` is no longer tested on it. | T76 |
| `rotated-pantry` | Generated lists are not rotations; reference answer is the steps of its halving search. | Confirmed. Opt in. | `rotated_sorted` with `target` | "Always a sorted list of distinct numbers rotated by some amount." `target` may be absent (`-1`). | Pass to fail: no. Fail to pass: likely for halving-search solutions. | T78 |
| `rush-slots` | Spans with `a > b` are generated; the reference's answer is its own greedy method. | Confirmed. Opt in. | `intervals` | `start <= end` always true; no Note about reversed spans. | Pass to fail: no. | T79 |
| `loop-entry` | Statement forbids out-of-range links; schema allows them and the reference treats an out-of-range exit as a loop. | Confirmed. Opt in, `end = "either"`, `stray_cells = false`. | `linked_list` | Every link is `-1` or a cell index; every cell is on the walk from `0`; the walk ends or enters one cycle. Remove the "loop reachable only through unvisited cells" rule. | Pass to fail: no. | T77 |
| `loop-flag` | Same as loop-entry. | Confirmed. Same shape. | `linked_list` | Same as loop-entry. | Pass to fail: no. | T77 |
| `nth-tail` | Schema allows invalid links and cycles; reference can return a value where no tail exists. | Confirmed. Opt in, `end = "terminates"`, with `values`. `n` keeps its range, so "fewer than `n + 1` cells, return `-1`" stays a real case. | `linked_list` | The walk always ends; lists always the same length; remove stray-cell rule. | Pass to fail: no. | T77 |
| `shared-link` | Schema allows bad heads, bad links and cycles; reference stops at bad indexes or repeats. | Confirmed. Opt in, `end = "terminates"`, `head_param = 1`, `second_head_param = 2`. Walks may share a tail or not. | `linked_list` with two heads | Heads always valid cells; both walks end; no loops. `-1` stays for "never meet". | Pass to fail: no. | T77 |
| `tail-mark` | Unequal lengths, bad links and cycles allowed; reference caps steps and can return a value without a tail. | Confirmed. Opt in, `end = "terminates"`, with `values`. Empty list still returns `-1`. | `linked_list` | Equal lengths; walk always ends; no step cap. | Pass to fail: no. | T77 |
| `peak-torch` | Statement promises one strict peak; schema allows flat lists and several peaks. | Confirmed. Opt in. The statement must say whether the top can be at either end; with `min_len = 2` it must, so `top_at_ends = true`. | `mountain` | "Rises strictly to one top, then falls strictly; one side may be empty." | Pass to fail: no. | T80 |
| `valley-low` | Statement promises a rotation; schema allows any distinct list; the halving search can miss the minimum. | Confirmed. Opt in. | `rotated_sorted` | Always a rotated sorted list. | Pass to fail: no. Fail to pass: likely. | T78 |
| `rate-gate` | Ticks promised in order; schema allows decreasing ticks and the reference uses negative elapsed time. | Confirmed. Opt in, `key_column = 0`. | `ordered_rows` | "Ticks never decrease" is now always true. Equal ticks stay allowed and need a stated rule if the reference has one. | Pass to fail: no. | T79 |
| `relay-gap` | Reversed endpoints allowed by the schema; not rejected by the reference. | Confirmed. Opt in. | `intervals` | `start <= end` always true. | Pass to fail: no. | T79 |
| `even-offering` | More groups than items allowed; reference returns the largest item. | Confirmed. Opt in. | `count_within` | `1 <= parts <= len(offers)` always true. | Pass to fail: no. | T80 |
| `lock-order` | Task lengths need not cover the tape; reference slices partial tasks and ignores leftovers. | Confirmed. Opt in. The sum of lengths is capped by the tape's `max_len` (24), so the builder draws fewer or shorter tasks. | `segments` | `len(wards) == sum(lens)` always true. Remove truncation and leftover rules. | Pass to fail: no. | T80 |
| `chain-toll` | Zero costs make "number of cheapest routes" ill-defined; reference counts across zero-cost edges and self-edges. | Opt in with costs `>= 1`, ends in `0` to `n - 1`, one cost per edge, repeated edges kept (each with its own cost), no self-loops. Reference stays a shortest-path count. | `weighted_edges` | Costs always at least `1`; `len(weights) == len(edges)`; every end is a node. Remove "extra entries ignored". | Pass to fail: no for solutions correct on positive costs. Solutions that only matched the old zero-cost counting were tested on cases that no longer exist. Fail to pass: likely for standard shortest-path counting. | T81 |
| `ember-split` | Mixed zero and positive values: the reference can stop early and its count can differ from the stated rule. | **Decided 11 Dec 2026 (Brighton): option B.** Keep zeros; fix the reference to count exactly. | None (no shape, no schema change) | A plain rule for zeros; exact-count reference; oracle by full enumeration; mixed-zero hand-derived cases. See D13.10. | **Yes:** expected values change on inputs that mix zeros and positive values, so a solution that matched the old reference can now fail. List for a re-solve notice. | T83 |
| `rune-gap` | Reference enumerates both choices per item; 30 zeros is exponential. | **Decided 11 Dec 2026 (Brighton): lower the input limit** so the current method stays inside `limits.time_ms` at the largest input and no existing verdict changes. A bounded counting reference (D13.11) is optional, not required. | Not a generator fix | Plain-voice rewrite. Constraints state the lower limit. Add a largest-size hidden case. | No for a solution that was accepted (every valid input is still valid and keeps its expected value). Inputs between the new and old limit are no longer tested. | T84 |
| `summon-rite` | Reference enumerates choices with no bound better than exponential for an unreachable target. | **Decided 11 Dec 2026 (Brighton): lower the input limit**, as rune-gap. A bounded sum-reachability reference (D13.11) is optional. | Not a generator fix | As rune-gap. | No, as rune-gap. | T84 |
| `diagonal-total` | `BLOCKED-test-retirement`: a proposed bump met an already retired case. | Not a generator fix. See D13.12: the published version is consistent; only the editorial update is stuck. | Not a generator fix | Editorial only (plain voice). | No. | T85 |
| `longest-run-length` | Same as diagonal-total. | Same as diagonal-total. | Not a generator fix | Editorial only. | No. | T85 |

All 15 contract-mismatch and generator packs named in the brief are confirmed after reading their public statement and schema. None is rejected. Two notes: `peak-torch` needs the "top at an end" rule written down, and `lock-order` needs the builder to respect the tape's maximum length.

### D13.10 ember-split: options for Brighton

The statement counts two-way splits of the list into two non-empty sides with equal totals, where positions are what is split (two splits that put the same positions on one side are the same split). The schema allows values of `0`. With a mix of zeros and positive values, the reference can stop before it has placed later zeros, so its count can be lower than the stated rule gives.

- **A1. No zeros at all.** Change the schema minimum from `0` to `1`. No shape is needed. Statement: "every value is at least 1". Reference unchanged on the remaining inputs. Smallest change, but loses the zero edge case, which is a real teaching point.
- **A2. Allow zeros only when every value is zero.** Needs a one-off shape rule. Awkward to explain and odd to a beginner. Not recommended.
- **B. Keep zeros and fix the reference.** Write the rule plainly ("each position goes to one side; a zero still counts as a position, so it doubles the number of splits") and change the reference to count it exactly (with at most 16 values, checking every way to assign positions is cheap). Expected values on mixed-zero inputs change, so solutions that matched the old reference can fail.

**Decided 11 Dec 2026 (Brighton): option B.** The rule is easy to state, the zero case teaches something, and the current behaviour is wrong against the statement, which the 7 Dec rule says to correct on the same slug. T83 does the migration: a version bump, a new seed, retired values, a `[[rotated]]` record, and a re-solve note for the packs list (CQO-65), because expected values change on inputs that mix zeros and positive values. A1 and A2 are not taken.

### D13.11 rune-gap and summon-rite: bounded references

- **rune-gap** (count the subsets whose total is at most `cap`): keep a table `ways[s]` = number of subsets seen so far with total `s`, for `s` from `0` to `cap` (at most 60). For each value `v`, go through `s` from high to low and add `ways[s - v]` to `ways[s]`. A zero value doubles every entry. The answer is the sum of the table. Work is length times `cap` (at most 30 by 61 steps).
- **summon-rite** (does some subset sum to `target`): keep the set of reachable totals. Totals stay between `-600` and `600`, so the set has at most 1201 entries. For each value, add `t + v` for every reachable `t`. The answer is whether `target` is in the set.
- **Judge revalidation for both:** after the limit is lowered, time the reference on the largest allowed inputs (all zeros for rune-gap; an unreachable target for summon-rite) in the sandbox under `limits.time_ms`; add one curated hand-derived hidden case at the largest size; rerun SBX-02 on the generated set, SBX-03 on every ghost and the four-language fixture gate.
- **Verdict impact (decided 11 Dec 2026, Brighton).** Lower the input limit so that no existing verdict changes: pick the largest length at which the current method, and a plain brute-force solution (`2^n` choices), still finish inside `limits.time_ms` (the design pass suggested about 20 values; T84 chooses the number by timing in the sandbox and writes it into the schema, Constraints and tracker). The bounded methods above are then optional, not required. A solution accepted on the old version is still accepted. The 30-value assumption in the first draft is withdrawn.

### D13.12 diagonal-total and longest-run-length

Read-only check on 11 Dec 2026:

- Public `meta.toml`: `pack_version` 6 and 7. No public change to either pack since the commit their approvals name.
- Private approval records: Brighton approved version 6 and version 7 on 22 Nov 2026. The private files of both packs are the same on `main` and on `fix/catalogue-quality-overhaul`.
- `retired-values.toml`: both slugs have retired values (14 and 17) and a `[[rotated]]` record for exactly versions 6 and 7.

So the published versions are consistent and approved. The tracker's `blocked` status is stale as a description of the pack. What is really stuck is the Batch 17 editorial rewrite. The most likely cause (read from the code, not yet run): bumping to versions 7 and 8 without a rotation record for the new version brings back the seed-free enumerated prefix, which includes retired values. The importer refuses that (`retired_hidden_value` or `rotation_missing`). The fix is the one already used for `count-pairs` in Batch 10: add a `[[rotated]]` record for the new version (Brighton approved the rotation mechanism on 7 Dec). Then the fill draws from the seeded tail only. T85 does this and corrects the two tracker rows.

### D13.13 The five tree packs already corrected with broken-input wording

`canopy-height`, `glow-sum`, `leaf-lanterns`, `lone-branches` and `mirror-bough` are at `pack_version` 2, approved on 8 Dec and in production. Each opts in later (T86), one pack at a time, with the D13.8 steps:

- Add `kind = "binary_tree"` (`vals = 0`, `left = 1`, `right = 2`) and a new seed. Bump to version 3. Add the `[[rotated]]` record and retire every replaced curated value.
- Statement: one Input sentence, "the three lists always have the same length and form one binary tree rooted at `0`; `-1` means no child". Remove these Notes: unreachable positions, out-of-range child index, shorter `left` or `right`, and "reached more than once or loops back".
- Pack by pack:
  - `canopy-height`: remove the right-before-left depth-first method; height is the plain node count of the longest root-to-leaf path. Keep "count nodes, not edges".
  - `glow-sum`: remove "add each node once". The answer is the sum of all values.
  - `leaf-lanterns`: remove "a node whose only links are bad is a leaf". A leaf has two `-1` children.
  - `lone-branches`: keep the plain definition of exactly one child; remove the rest.
  - `mirror-bough`: remove the seven-step method, including "return `1` after `8 * len(vals) + 17` steps". State the mirror rule plainly and keep "`[]` returns `1`" if the samples show it.
- References may drop their visited sets and step caps. Answers on valid trees must stay the same.
- Verdict change: no pass to fail for solutions correct on valid trees.

Other corrected packs whose Notes describe broken input (for example `kindred-path`, `bst-ward`, `merge-glow`, `chain-length`, `reorder-embers`, `reverse-order`, `ring-width`, the span packs and the graph packs that ignore bad edges) can opt in the same way. They are not part of this delta. T86's report lists them as candidates for Brighton.

### D13.14 Risks

| Risk | Mitigation |
|---|---|
| A builder has a bug and makes an invalid input. | `contains` checks every candidate; engine property tests run 2000 inputs per shape; `GEN-02` checks 200 per pack. |
| Shrinking stalls because most element moves break the shape. | Shape-specific `shrink_moves`; a test that a large failing tree shrinks to a small one in the budget. |
| An old judge reads a `shaped` schema. | Deploy the judge and importer first; T89 checks the deployed version before import. Unshaped rows are unchanged. |
| The shaped stream is too small for `hidden_count` (tiny schemas). | `hidden_count_shortfall` already refuses the import. Lower that pack's `hidden_count` and record why in the tracker. |
| Public CI cannot check samples against the shape. | Assembled validation in every batch gate; see D13.2. |
| A behaviour change hides in a "simplified" reference. | The oracle check and a reference-before-and-after run on 300 shaped inputs must agree. |
| Seeds or hidden values leak into docs. | Examples use invented values and no seed; `pack-secret-scan.sh` on every changed public file. |
| Re-solve noise for learners. | Only `ember-split` (option B) can turn a pass into a fail; T64's compatibility report lists it. `rune-gap` and `summon-rite` lower their input limit, so no accepted solution changes verdict. |

### D13.15 Out of scope

- Changing the four schema types or adding new parameter types.
- Turning the shape on for any pack not named in D13.9 or D13.13.
- Re-judging stored submissions.
- Writing approval records, importing to production, deploying.
- Weighted trees, grids with walls as a shape, string shapes, more than one shape per pack.
- Moving the declaration to public `meta.toml` (possible later; D13.2).
