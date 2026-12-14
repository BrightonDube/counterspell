# Shape migration: dry runs (T88)

Recorded 12 Dec 2026 for `catalogue-quality-overhaul` T87 and T88. Counts and slugs only. No hidden value appears here. The runs were made outside Kiro at public HEAD `97312e26` and private HEAD `6920750`.

## The 26 migrated packs, by batch

- `batch-22` (binary_tree): `ember-diameter` (version 3), `shared-ancestor` (2)
- `batch-23` (linked_list): `loop-entry` (2), `loop-flag` (2), `nth-tail` (2), `shared-link` (2), `tail-mark` (2)
- `batch-24` (rotated_sorted): `rotated-pantry` (2), `valley-low` (2)
- `batch-25` (intervals, ordered_rows): `rush-slots` (2), `relay-gap` (3), `rate-gate` (2)
- `batch-26` (mountain, count_within, segments): `peak-torch` (2), `even-offering` (2), `lock-order` (2)
- `batch-27` (weighted_edges): `chain-toll` (2)
- `batch-28` (no shape, option B): `ember-split` (2)
- `batch-29` (no shape, input limit lowered): `rune-gap` (2), `summon-rite` (2)
- `batch-30` (no shape, editorial): `diagonal-total` (7), `longest-run-length` (8)
- `batch-31` (binary_tree): `canopy-height` (3), `glow-sum` (3), `leaf-lanterns` (3), `lone-branches` (3), `mirror-bough` (3)

`ember-diameter` and `relay-gap` were bumped to version 3 in T87 Fix Wave 1. The version in brackets is the version after migration.

## T87: independent re-review

- All 26 packs passed two independent read-only reviewer sessions (Sonnet 5.5, `pack-reviewer` agent). Each has a review stamp and a validator stamp in `target/pack-reports/batch-22` to `batch-31` (gitignored).
- Stamp rule: both passes with no blocker and no major finding, correctness 5, originality at least 4, mean at least 4.
- Rounds: 7 packs passed in round 1. 19 were fixed (Fix Waves 1 to 3) and re-reviewed. 14 passed in round 2. The last 5 (`nth-tail`, `valley-low`, `mirror-bough`, `peak-torch`, `even-offering`) passed in round 3.

## T88: dry runs

- **Assembled validation:** 205 of 205 packs, 0 errors, 0 warnings (`validate --deny-warnings --private-root`).
- **Sandbox fill:** the production S10 fill and S11 ghost legs (`sbx_pack_ghosts`, rootless local daemon) pass for all 26 migrated packs. The four-language fixture gate (`sbx_pack_props`, `SBX_CURATED=1`) passes for all 26.
- **Not run:** the database-backed `validate-sandbox` command. It needs an imported version, and the 26 are refused until Brighton re-approves them (T89).
- **Importer dry run** (`import --dry-run --deny-warnings`, local dev database, writes nothing): 205 report lines. Exactly the 26 migrated packs report `refused:approval_mismatch`. The other 179 report `created`, because the local dev database holds only 8 seeded packs, so `unchanged` cannot be shown locally. There were 0 other refusals and 0 validation, schema or signature errors. The production dry run is part of T89.

## Verdict-change packs

- `ember-split` (option B) can turn a pass into a fail on inputs that mix zeros and positive values. It is on the re-solve notice list.
- `rune-gap` and `summon-rite` lower the input limit from 30 to 20 values. No accepted solution changes verdict.
- `relay-gap`: the reference was corrected in T87 Fix Wave 1 (sort by end, then start). The old reference undercounted one gap-0 case.

## What T89 needs

1. Deploy the build that supports the new input shapes (Shaped support).
2. Brighton re-approves `batch-22` to `batch-31` with `scripts/pack-approve-batch.sh`.
3. Production dry run of the importer. Expect only the 26 packs to change.
4. Brighton imports. Agents do not import into production.
5. Run `validate-sandbox` for the 26 packs after import.
