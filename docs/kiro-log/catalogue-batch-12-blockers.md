# catalogue-batch-12 notes and blockers

Task 4.1, static pack validation of the 10 Batch 12 packs. Slugs, codes and counts only. No hidden values are recorded here.

## Result

All 10 packs pass static validation and the Python sandbox leg. No pack content needed fixing, and no check, threshold or test was changed.

## Open items for Brighton (not failures of 4.1)

1. **The local private checkout is stale.** `~/code/counterspell-packs-private`, which `COUNTERSPELL_PACKS_PRIVATE_ROOT` points to, was last fetched on 22 Nov. It sits on branch `devin/c40-retired-rotated-records` and holds 6 packs. The 10 Batch 12 packs exist only on the remote `main` (`c4d49ba`). With the stale checkout, `sbx_batch12`, `starter_packs` and the MCP dogfood test either skip or fail with "private part missing". For 4.1 I ran `git fetch origin` there (remote-tracking refs only; branch and working tree untouched) and exported the 10 pack trees from `origin/main` to a scratch directory outside both repos. To refresh it, run `git -C ~/code/counterspell-packs-private checkout main` and `git pull --ff-only`. I did not switch the branch because it is the operator's.
2. **`counterspell-grimoire validate` has no public/private pair mode.** The CLI calls `validate_static` on one tree (`pack::load`). The pair loader (`validate_static_pair`, which uses `pack::load_pair`) is library-only. I ran the CLI on assembled trees from `scripts/pack-assemble.sh`, the same path `scripts/pack-batch.sh` uses. I covered the pair loader with the existing `sbx_batch12` test, which calls `record::build_pair` and fails on any static error. Both loaders pass. Adding a `--private-root` flag would be a feature change, so I did not make it.
3. **Sandbox leg was Python only in the first 4.1 run.** Superseded: the four-language gate ran on 5 Dec; see "Task 4.3 four-language gate (rerun 5 Dec)".

## Not verified here

- Task 4.2 is still open (see below). 4.3 and 4.4 are closed by the 5 Dec rerun.
- That each pack's `approval.toml` content hash matches the current files. That is the importer's check and belongs to 4.4 and 5.1.
- The notes in `tasks.md` still apply: B12-05 is ticked while B12-04 is open, so reconcile that before relying on the publish (R5).

## Task 4.2 review

Scope: the reviewer checklist (`.kiro/pipeline/checklists/reviewer.md`) run on the 10 batch-12 packs. Only the public files and counts from the private tree were read. No hidden value, seed, reference body or ghost input is recorded here.

Checks run (a script over the files, nothing executed):

| Pack | Difficulty | Concepts | Reference lines | Known ghosts | Hint rungs | Originality sections | Sentence over 25 words in Task |
|---|---|---|---|---|---|---|---|
| rune-toll | easy | 3 | 5 | 3 | 4 | 5 of 5 | 0 |
| near-mark | easy | 2 | 9 | 3 | 4 | 5 of 5 | 0 |
| toll-count | easy | 3 | 6 | 3 | 4 | 5 of 5 | 0 |
| light-isles | easy | 3 | 15 | 3 | 4 | 5 of 5 | 0 |
| ember-road | medium | 4 | 24 | 3 | 4 | 5 of 5 | 0 |
| wood-span | medium | 4 | 25 | 3 | 4 | 5 of 5 | 0 |
| toll-hop | medium | 3 | 26 | 3 | 4 | 5 of 5 | 0 |
| wide-ferry | medium | 5 | 25 | 3 | 4 | 5 of 5 | 1 |
| chain-toll | hard | 4 | 29 | 3 | 4 | 5 of 5 | 0 |
| ebb-road | hard | 3 | 25 | 3 | 4 | 5 of 5 | 0 |

Each pack has 12 hidden cases, and the split is four easy, four medium and two hard, as the batch requires. No `ORG-` marker appears in any pack. Every rung 3 hint has three code lines or fewer.

Findings:
- `ebb-road` (hard), major, RV-difficulty-1. It has 3 concepts and a 25-line reference. Three of the four medium packs have 4 or 5 concepts. The checklist has no numeric rubric, so this is a judgement. Brighton or the pack author should decide whether to change the concept tags or the difficulty label. I did not change the pack.
- `wide-ferry` (medium), minor, RV-access-1. One sentence in the Task section runs over 25 words. The checklist says "where possible". I did not change the wording.
- `rune-toll` (easy), minor, RV-hints-2. Its rung 3 gives three lines of working code, not pseudo-code. It is within the line limit, so this is a note for the author only.

Manual read, 5 Dec (RV-correctness-2 and RV-ghost-2). Verdicts only; no value, seed or program text is recorded here. The read used the private hidden and known-ghost files and the incorrect programs from the `origin/main` export.

| Pack | RV-correctness-2 (12 hidden cases) | RV-ghost-2 (3 explanations) |
|---|---|---|
| rune-toll | pass | pass |
| near-mark | pass | pass |
| toll-count | pass | pass |
| light-isles | pass | pass |
| ember-road | pass | pass |
| wood-span | pass | pass |
| toll-hop | pass | pass |
| wide-ferry | pass | pass |
| chain-toll | pass | pass |
| ebb-road | pass, with finding RV-correctness-3 | pass |

Method: each expected value was derived by hand from the statement, and each ghost's recorded wrong answer was derived by hand from its incorrect program. Every explanation names the mistake that its program makes.

- `ebb-road`, minor to major, RV-correctness-3 (new). The statement reserves `-1` for "no road reaches", but tolls can be negative, so `-1` is also a legitimate cheapest toll. One hidden case ("the negative arc wins") has a true cheapest toll of exactly `-1`. A solution that returns "unreachable" there passes by coincidence, so that case cannot tell the two meanings apart. The expected value itself is correct. Fixing it means changing a sentinel or a case, which is a content decision for Brighton or the author. I did not change the pack.

Task 4.2 stays unticked. The manual read is now done and passes, but two `ebb-road` findings are open for Brighton: RV-difficulty-1 (the hard label) and RV-correctness-3 (the `-1` sentinel clash).

## Task 4.3 sandbox gate (first run, Python only)

Run on the rootless sandbox daemon at `/run/user/1000/docker.sock` only. No pack code ran on the host. `sbx_batch12` passed for all 10 packs (S10 fill, S11 ghost leg: every `incorrect/` program yields a counterexample, the reference returns not-found within budget). **The statement that followed in the first version of this file, that no JavaScript, Java or C++ reference existed, was wrong.** Every pack has public `packs/<slug>/fixtures/{python,javascript,java,cpp}/known_correct.*`, and the four-language gate is `crates/catalogue-cli/tests/sbx_pack_props.rs`. Ghost programs are Python only across the whole private catalogue by design, because the Python reference is the only expected-output authority. No other-language ghosts are needed.

## Task 4.3 four-language gate (rerun 5 Dec)

Gate: `sbx_pack_props` (each fixture against the Python reference on generated schema-valid inputs, through the real driver protocol, under the pack comparator, with a repeatability check and a JSON round-trip check) on the rootless daemon only. Environment as the supervisor's: private export of `origin/main` at `c4d49ba`, `SBX_PACKS` set to the 10 batch-12 slugs. The Python ghost leg is `sbx_batch12`, rerun in the same session.

### Result: all 10 batch-12 packs pass in all four languages

Final run, 12 generated inputs per leg (the public samples first, then the seeded cases), each followed by an identical repeat call.

| Pack | python | javascript | java | cpp |
|---|---|---|---|---|
| rune-toll | pass | pass | pass | pass |
| near-mark | pass | pass | pass | pass |
| toll-count | pass | pass | pass | pass |
| light-isles | pass | pass | pass | pass (fixed) |
| ember-road | pass | pass | pass | pass (fixed) |
| wood-span | pass | pass | pass | pass |
| toll-hop | pass | pass | pass | pass (fixed) |
| wide-ferry | pass | pass | pass | pass (fixed) |
| chain-toll | pass | pass | pass | pass (fixed) |
| ebb-road | pass | pass (fixed) | pass | pass |

"Fixed" means the fixture needed a content fix, listed below. `sbx_batch12` (Python reference and ghost-must-fail for all 10 packs) passed again on the same code.

### Root cause of the `alloc-rite/cpp` failure

The result the oracle returned was `Crashed { CompileError, TimedOut }`. The C++ compile did not finish inside `compile_budget_ms` (10 s). The fixture and driver are correct, and the same pack passed on the next run (compile 2.4 s).

The cause is a cold toolchain image. I dropped the page cache for the rootless daemon's data root with `posix_fadvise(DONTNEED)` and timed the first compile of the pinned `gcc:14` image: **110 s cold, then 2.7 to 3.2 s warm.** The supervisor's run and my first run both followed a long idle period, so `gcc` was cold and the first C++ compile hit the 10 s budget. alloc-rite is simply the first pack in sort order, so it always paid the cold cost. It was not a code bug: it failed on a cold cache and passed on a warm one.

Fix, in the test harness only (`sbx_pack_props.rs`): before the first checked leg of each language, the harness runs one throwaway evaluation under a catalogue copy whose `compile_budget_ms` is raised to 600 s, and discards the answer. Every checked leg then runs with the shipped budget and the shipped `CALL_LIMIT`. The shipped `languages.toml`, the judge and the comparison are untouched. After the warm-up was added, the run from a cold cache passed alloc-rite and continued. Unit test: `warm_budget_rewrites_only_compile_budget_lines`.

Production note for Brighton: a first C++ submission on a cold host could hit the 10 s compile budget and return a compile error for a valid program. Warm the `gcc` image after each pull or restart on the VPS. I did not change the budget.

### Other changes in this rerun

- `SBX_PACKS=slug1,slug2` pack filter in `sbx_pack_props.rs`. Unset or blank keeps all packs; an unknown slug fails the run. Documented in the file header. Unit test: `select_packs_filters_by_slug_and_rejects_unknown`.
- Each checked leg prints `sbx_pack_props: <slug>/<lang> ok (<n> inputs, repeat identical)`. A failure message now names the kind of result (returned, crashed with the exception class, timed out, garbled) and never carries a payload.

### Fixture defects found and fixed (test-only programs; the Python reference is untouched)

Compile-checked with `g++ -fsyntax-only` against the shipped driver in one sandbox container (all 205 C++ fixtures), `javac` in one sandbox container (all Java fixtures), then the gate.

- C++, 46 fixtures used a standard container without including its header (`<queue>`, `<set>`, `<map>`, `<unordered_map>`, `<deque>`, `<functional>`). Added the includes at the top of each fixture. The driver supplies `<vector>` and `<string>` only, and a solution is expected to include the rest like any C++ file, so I did not change the driver. Batch 12: light-isles, ember-road, toll-hop, wide-ferry, chain-toll. The other 41 are outside batch 12. (`chain-length` C++ was also rewritten, below.)
- `ebb-road/javascript`: `-10 ** 15` is a JavaScript syntax error. Changed to `-(10 ** 15)`.
- Outside batch 12: `chain-length` (all four languages) followed cycles and out-of-range indices that the generator's `int_array` schema can produce, so it looped or crashed. It now guards like the reference. `deadline-dial` JavaScript and Java broke deadline ties differently from the reference and JavaScript mishandled odd-length input. `drain-order` JavaScript mishandled odd-length input. `ember-words` Java did not compile (`boolean[]` for a `long[]`).

### Full suite (all 205 packs), final run (5 Dec)

Run once at the end over all published packs on the rootless daemon only, `timeout 5400`, finished in 1242 s: **205 of 205 packs pass in Python, JavaScript, Java and C++ (820 of 820 legs), including all 10 batch-12 packs.** Every leg printed `ok` with an identical repeat; 760 legs ran 12 generated inputs and 60 ran 11 (the number varies with how many public samples a pack has).

The twelve packs that failed in the earlier run were all fixture defects. No judge, driver, `languages.toml`, check, threshold or hidden test was changed.

| Pack | Earlier failure | Cause | Fix |
|---|---|---|---|
| `lit-order`, `reverse-order`, `reorder-embers` | Python IndexError | Fixture walked `nxt` without the reference's bounds and step guard | Added bounds and step guard, all four languages |
| `loop-entry`, `loop-flag` | Python IndexError | No bounds check before `nxt[i]` | Same |
| `merge-glow` | Python IndexError | No bounds check or step budget | Same |
| `nth-tail`, `shared-link`, `tail-mark` | Python timed out | No cycle or step guard | Same |
| `lock-order` | Java driver exited | **Fixture bug, not a driver bug.** `Arrays.copyOfRange(wards, at, ...)` throws when `at` passes the array length (the generated `lens` can sum past `wards.length`). The driver correctly reported a user exception as a crash. The C++ fixture had the same flaw (iterators past `end()`). | Clip the slice like a Python slice, Java and C++ |
| `ring-width`, `rune-dial` | C++ compile killed at the 256 MB limit | Fixtures used `<map>`, `<set>`, `<deque>`, `<queue>`, `<functional>` | Rewritten with plain vectors and a small insertion sort. Same results, no extra headers. Compile memory limit and `-O2` are unchanged |

Product note, not a decision I made: the 256 MB compile limit is close for C++ solutions that use several standard containers (earlier measured peak about 262 to 270 MB for `chain-toll`, `ring-width` and `rune-dial` fixtures). `chain-toll` still passes. A learner's C++ solution that uses many containers could hit the same OOM kill and get a compile error for a valid program. Whether to raise the compile step's memory or accept it is open for Brighton.

## Task 4.4 gate record

| Gate | Result | Open item |
|---|---|---|
| 4.1 static validation, Python sandbox leg | Passed for all 10 packs | None |
| 4.2 review checklist | Objective checks pass. Manual read (RV-correctness-2, RV-ghost-2) passes for all 10 packs, 120 hidden cases and 30 ghosts | `ebb-road` difficulty (RV-difficulty-1, major) and the `-1` sentinel clash (RV-correctness-3). Both need Brighton or the author. 4.2 stays open |
| 4.3 sandbox gate, Python reference and ghosts (`sbx_batch12`) | Passed for all 10 packs | None |
| 4.3 sandbox gate, four languages (`sbx_pack_props`) | Passed for all 10 packs in Python, JavaScript, Java and C++. Full suite: 205 of 205 packs, 820 of 820 legs | None |

**The batch is not cleared.** Task 4.2 is open, so B12-04 is open. Under R5 a batch with an open gate stays unpublished until Brighton settles the two `ebb-road` findings.

**B12-05 ordering (open product decision for Brighton).** B12-05 (tasks 5.1 and 5.2, import and publish) was ticked before B12-04 was finished, and B12-04 is still open because task 4.2 is open. The sandbox gates (4.1, 4.3) now pass. The review gate does not, because of the two open `ebb-road` findings below. Under R5, a batch with an open gate stays unpublished. Brighton needs to choose one of:

1. Unpublish the batch (or `ebb-road` alone) until B12-04 passes and he approves it.
2. Explicitly accept the open items as known, and record that acceptance.

I make no recommendation between these and have not changed tasks 5.x or any publish state.

Open questions for Brighton, both about `ebb-road`:

- **Difficulty label** (RV-difficulty-1, major): whether the `hard` label is right.
- **`-1` sentinel clash** (RV-correctness-3): the statement reserves `-1` for "no road reaches", but tolls can be negative, so `-1` is also a legitimate cheapest toll. Fixing it means changing the sentinel or a hidden case, which is a content decision.

Task 4.4 is ticked: the results and every open failure are recorded above and are accurate as of 5 Dec.
