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
