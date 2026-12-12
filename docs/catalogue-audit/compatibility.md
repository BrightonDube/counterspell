# Compatibility and migration report (T64, partial)

**Status.** T64 is still open. This file has only the "Shape migration (T76 to T86)" section so far. The other T64 sections (the rest of the catalogue, and the full solved-status and analytics roll-up) are not written yet.

## Shape migration (T76 to T86)

26 packs. Old version is the `pack_version` in `packs/<slug>/meta.toml` at commit `390750bd`. New version is the version after T87. `ember-diameter` and `relay-gap` were bumped a second time in T87 Fix Wave 1, which is why they sit at 3.

Every pack except `diagonal-total` and `longest-run-length` is a shape migration: new valid-input generator, new seed, old hidden values retired with a `[[rotated]]` record. Those two are editorial: statement rewrite and a rotation record for the new version, with no hidden case, sample, seed or reference change.

| Pack | Batch | Class | Old version | New version | Solved status affected | Hints, ghosts, analytics affected |
|---|---|---|---|---|---|---|
| `ember-diameter` | 22 | shape migration | 1 | 3 | No | Hints re-checked; old hidden values retired; version number changes |
| `shared-ancestor` | 22 | shape migration | 1 | 2 | No | Same as above |
| `loop-entry` | 23 | shape migration | 1 | 2 | No | Same as above |
| `loop-flag` | 23 | shape migration | 1 | 2 | No | Same as above |
| `nth-tail` | 23 | shape migration | 1 | 2 | No | Same as above |
| `shared-link` | 23 | shape migration | 1 | 2 | No | Same as above |
| `tail-mark` | 23 | shape migration | 1 | 2 | No | Same as above |
| `rotated-pantry` | 24 | shape migration | 1 | 2 | No | Same as above |
| `valley-low` | 24 | shape migration | 1 | 2 | No | Same as above |
| `rush-slots` | 25 | shape migration | 1 | 2 | No | Same as above |
| `relay-gap` | 25 | shape migration | 1 | 3 | No new change from the migration. The reference was corrected in T87 Fix Wave 1 (it undercounted one gap-0 case) | Same as above |
| `rate-gate` | 25 | shape migration | 1 | 2 | No | Same as above |
| `peak-torch` | 26 | shape migration | 1 | 2 | No | Same as above |
| `even-offering` | 26 | shape migration | 1 | 2 | No | Same as above |
| `lock-order` | 26 | shape migration | 1 | 2 | No | Same as above |
| `chain-toll` | 27 | shape migration | 1 | 2 | No | Hints rewritten; old hidden values retired; version number changes |
| `ember-split` | 28 | shape migration | 1 | 2 | **Yes.** Option B can turn a pass into a fail on inputs that mix zeros and positive values. On the re-solve notice list | New known ghost; old hidden values retired; version number changes |
| `rune-gap` | 29 | shape migration | 1 | 2 | No. Input limit drops from 30 to 20 values; no accepted solution changes verdict | Old hidden values retired; version number changes |
| `summon-rite` | 29 | shape migration | 1 | 2 | No. Same limit change, no verdict change | Same as above |
| `diagonal-total` | 30 | editorial | 6 | 7 | No | Statement only; hidden cases, ghosts and hints unchanged; version number changes |
| `longest-run-length` | 30 | editorial | 7 | 8 | No | Same as above |
| `canopy-height` | 31 | shape migration | 2 | 3 | No | Hints rewritten; ten curated hidden cases across the five packs replaced and retired; version number changes |
| `glow-sum` | 31 | shape migration | 2 | 3 | No | Same as above |
| `leaf-lanterns` | 31 | shape migration | 2 | 3 | No | Same as above |
| `lone-branches` | 31 | shape migration | 2 | 3 | No | Same as above |
| `mirror-bough` | 31 | shape migration | 2 | 3 | No | Same as above |

Notes:

- Only `ember-split` can change a user's solved status.
- Every pack here needs Brighton's approval of the new version before import. Until then the importer refuses it with `approval_mismatch`.
- Counts and slugs only. See `shape-migration.md` for the dry-run results.
