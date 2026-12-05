# catalogue-batch-12 notes and blockers

Task 4.1, static pack validation of the 10 Batch 12 packs. Slugs, codes and counts only. No hidden values are recorded here.

## Result

All 10 packs pass static validation and the Python sandbox leg. No pack content needed fixing, and no check, threshold or test was changed.

## Open items for Brighton (not failures of 4.1)

1. **The local private checkout is stale.** `~/code/counterspell-packs-private`, which `COUNTERSPELL_PACKS_PRIVATE_ROOT` points to, was last fetched on 22 Nov. It sits on branch `devin/c40-retired-rotated-records` and holds 6 packs. The 10 Batch 12 packs exist only on the remote `main` (`c4d49ba`). With the stale checkout, `sbx_batch12`, `starter_packs` and the MCP dogfood test either skip or fail with "private part missing". For 4.1 I ran `git fetch origin` there (remote-tracking refs only; branch and working tree untouched) and exported the 10 pack trees from `origin/main` to a scratch directory outside both repos. To refresh it, run `git -C ~/code/counterspell-packs-private checkout main` and `git pull --ff-only`. I did not switch the branch because it is the operator's.
2. **`counterspell-grimoire validate` has no public/private pair mode.** The CLI calls `validate_static` on one tree (`pack::load`). The pair loader (`validate_static_pair`, which uses `pack::load_pair`) is library-only. I ran the CLI on assembled trees from `scripts/pack-assemble.sh`, the same path `scripts/pack-batch.sh` uses. I covered the pair loader with the existing `sbx_batch12` test, which calls `record::build_pair` and fails on any static error. Both loaders pass. Adding a `--private-root` flag would be a feature change, so I did not make it.
3. **Sandbox leg is Python only.** `sbx_batch12` covers the Python reference, which is authoritative for expected outputs. The four-language reference and ghost run is task 4.3, still open.

## Not verified here

- Task 4.2 (review checklist), 4.3 (four-language sandbox gate) and 4.4 (gate record).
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

Not checked, so the review is incomplete:
- RV-correctness-2 (each hidden expected value follows from the statement) and RV-ghost-2 (each explanation matches its incorrect program). Both need a manual read of the private hidden and known-ghost files. The S10 and S11 gate in task 4.3 covers the ghost behaviour, but not the wording of each explanation.

Task 4.2 stays unticked. The objective checks pass, but the review is not complete and one difficulty finding is open.

## Task 4.3 sandbox gate

Run on the rootless sandbox daemon at `/run/user/1000/docker.sock` only. No pack code ran on the host. The private tree was read from a scratch export of `origin/main` at `/tmp/cs-private-b12`, because the operator checkout is on another branch and was not switched. The scratch export is deleted after this run. The vault passphrase file was not read.

Preconditions:
- cgroup v2 delegation: `cpuset`, `cpu`, `io`, `memory` and `pids` are delegated to `user@1000.service`. `docker --context rootless info` shows no "No ... support" warnings. The delegation drop-in from the 15 Nov notes is in effect.

Python leg (run once):
- `sbx_batch12` (`cargo test -p counterspell-catalogue-cli --features sandbox --test sbx_batch12 -- --ignored --test-threads=1`): **passed** for all 10 packs. Each pack ran the S10 fill (samples, curated and generated hidden cases, known ghosts, retired-value check). The S11 ghost leg asserted that every `incorrect/` program yields a counterexample and that the reference returns not-found within budget.

Other languages (JavaScript, Java, C++): **cannot run; the gate is incomplete.**
- The private tree has only Python programs. Across all packs there are 205 `reference/` files and 595 `incorrect/` files, and all are `.py`. No batch-12 pack has a JavaScript, Java or C++ reference or incorrect program.
- `sbx_batch12` checks only the Python reference, which is the authoritative source for expected outputs. It has no per-language leg.
- Writing those reference and ghost programs would be new pack content. That is a content decision for Brighton and the author, so I did not write them.
- Blocker: the JavaScript, Java and C++ legs of the four-language gate need a reference and incorrect programs for each of the 10 packs, plus a test leg that runs them. Until then the reference-and-ghost gate is only proven for Python.

Task 4.3 stays unticked.

## Task 4.4 gate record

| Gate | Result | Open item |
|---|---|---|
| 4.1 static validation, Python sandbox leg | Passed for all 10 packs | None |
| 4.2 review checklist | Objective checks passed. Review incomplete | `ebb-road` difficulty (major). RV-correctness-2 and RV-ghost-2 not yet read |
| 4.3 sandbox gate, Python | Passed for all 10 packs on the rootless daemon | None |
| 4.3 sandbox gate, JavaScript, Java, C++ | Not run. No programs exist for these languages | Needs references and incorrect programs for all 10 packs, plus a test leg |

**The batch is not cleared.** Tasks 4.2 and 4.3 are open, so B12-04 is open and the gate does not pass for all languages. Under the rule that a failed gate keeps the batch unpublished, the batch should be treated as unpublished until these open items are closed.

**B12-05 ordering.** B12-05 (tasks 5.1 and 5.2, import and publish) was ticked before B12-04 was finished. The gate results above do not support that publish. Brighton should decide whether to keep the batch live, unpublish it, or finish the gates first. I did not change tasks 5.x.

Task 4.4 is left unticked here. The record is written, but the gate it records is not complete.
