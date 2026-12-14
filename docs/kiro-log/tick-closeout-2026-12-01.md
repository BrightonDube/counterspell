# Tick closeout, 2026-12-01

Follow-up to `docs/kiro-log/tick-reconcile-2026-12-01.md`. Checkboxes only, plus
this evidence note. No production or server changes.

## Live catalogue check

`GET https://counterspel.online/api/problems` (the list used by `/problems`)
returned 200 problems: 82 easy, 78 medium, 40 hard.

That list is capped by `LIST_CAP = 200` in `crates/server/src/catalogue/read.rs`
(CAT-A3 / design decision D15), ordered by `track.sort_order, slug`. The repo
has 205 published packs, so five published slugs are omitted from the public
list even though they are live:

| Slug | Difficulty | Batch | `GET /api/problems/{slug}` |
|---|---|---|---|
| `mod-toll` | easy | 16 | 200 |
| `prime-ward` | medium | 16 | 200 |
| `quad-mark` | easy | 16 | 200 |
| `rect-span` | medium | 16 | 200 |
| `quorum-votes` | easy | 19 | 200 |

Every one of the 205 published repo slugs returned HTTP 200 on
`GET https://counterspel.online/api/problems/{slug}`, and live difficulties
matched `packs/*/meta.toml` exactly: 85 easy, 80 medium, 40 hard.

The five base packs (`count-pairs`, `diagonal-total`, `lantern-ledger`,
`longest-run-length`, `mirror-signal`) are all easy. The 200 new packs are
80 easy, 80 medium and 40 hard. Every published pack has
`fixtures/{python,javascript,java,cpp}/` present. Brighton confirmed he had
already checked the packs on the live site.

The 26 November audit recorded an authored-200 split of 82/80/38 with an
owner decision pending. The current repo and the live detail API both now
show 80/80/40.

## Ticked

- **CPX02.** Brighton confirmed the shared chess sprite work was done, including
  after the later #158 redesign.
- **B03-05, B04-05, B05-05, B06-05, B08-05, B09-05, B10-05, B11-05, B12-05,
  B13-05, B14-05, B15-05, B16-05, B17-05, B18-05, B19-05, B20-05.** Packs in
  each batch are `status = "published"` in the repo and fetchable on the live
  detail API. Already-ticked publish tasks (B01-06, B02-06, B07-05) were left
  alone.
- **B20-06 and CP22.** Counted from `packs/*/meta.toml`: 200 new packs, 80/80/40,
  four-language fixtures complete. Live detail API matches.
- **CP16, CP17, CP18, CP19.** The only remaining blocker was the Bxx-05
  publish/verify tasks in those batch groups.

## Left unchanged

- **B12-04** stays `[~]`. Commit `513a0d34` (#148) marked it that way even
  though the message records static gates and S10/S11 sandbox legs, noting
  that private-side approval stamps would follow.
- **CPX05** and the chess-profile-polish completion checklist (tasks.md lines
  17–21): still need recorded owner visual sign-off and production
  verification.
- **production-audit-fixes PA03–PA08** and **CP20, CP21, CP23, CP24, CP25**:
  still open. AUD-26 is live-verified in the ledger; AUD-27 is live-verified
  with the old 82/80/38 deviation note; many earlier findings (AUD-11–AUD-25,
  AUD-28) remain open or human-gated.
- **deploy-ops T01, T23–T32, T34** and the final host checklist: `[HUMAN]`.
- **pack-authoring-pipeline PA20 and PA28:** `[HUMAN]`.

## List-cap note

`/problems` cannot show the full live catalogue until `LIST_CAP` is raised
above 205 or the list is paginated. This does not block the publish ticks:
the five omitted slugs are published and serve on the detail API.
