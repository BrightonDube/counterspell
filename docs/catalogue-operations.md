# Catalogue operations runbook

How an operator imports, validates, publishes and seeds catalogue problems with
the `counterspell-catalogue` binary (`crates/catalogue-cli`, decision D2; moved
out of `crates/judge` per the 15 Nov decision). This document
names environment variables; it never contains a value, a credential or a URL.
Source of truth: `.kiro/specs/problem-catalogue/design.md`.

## Environment

| Variable | Meaning |
|---|---|
| `CATALOGUE_DATABASE_URL` | Postgres connection for the operator role. The name is logged on misuse; the value is never printed. |
| `CATALOGUE_OPERATOR` | Operator label written to `catalogue_events` (defaults to `$USER`). |

All commands share exit codes: `0` ok, `1` refused packs or failed checks,
`2` usage, infrastructure or missing-runner error.

## The private checkout (CAT-PT14)

Hidden data (hidden tests, generator seeds, the reference, known ghosts,
approval file) lives in the private repository, not in `packs/`. The operator
makes a local checkout **outside the public repo** using a read-only deploy key
or token that is handed to git by the operator — never stored in the repo,
never passed to the binary — and **deletes the checkout after the import**.
The importer itself never runs git, never fetches and never holds a credential
(CAT-PT4); it only reads the directory passed as `--private-root`.

`--private-root` must exist, be readable, and sit outside the public packs
tree. A missing or unreadable root stops the whole run before any database
connection. Its layout mirrors the public tree: `<private-root>/packs/<slug>/`
holds that slug's private files plus `approval.toml`; `retired-values.toml`
sits at the root.

## Commands

```text
counterspell-catalogue import [--slug <slug>] [--packs <dir>] --private-root <dir> \
    [--static-only | --sandbox] [--dry-run] [--deny-warnings] [--json]
counterspell-catalogue validate-sandbox <slug> [--packs <dir>] --private-root <dir>
counterspell-catalogue publish <slug> [--version <n>]
counterspell-catalogue unpublish <slug>
counterspell-catalogue list
counterspell-catalogue seed-dev --static-only --private-root <dir>
counterspell-catalogue seed-demo --private-root <dir>
```

### import

Reads the public pack tree and the private checkout, joins them by slug, runs
the static and (unless `--static-only` or `--dry-run`) sandbox checks, and
writes one immutable version per pack that passes. Per-pack lines report
`created`, `unchanged` or `refused:<code>`.

- `--dry-run` plans every pack and writes nothing — no catalogue rows and no
  taxonomy rows. Use it to preview a checkout.
- `--static-only` runs the pipeline up to (but not into) the sandbox: taxonomy
  syncs, the approval gate still applies, no `hidden_*` rows are written.
- `--deny-warnings` turns grimoire warnings into refusals.
- `--json` prints one report object per line with slug, outcome, counts and a
  hash prefix — never private paths or values.

### The draft gate and the bump rule

A pack is imported only when `meta.toml` says `status = "published"`;
`status = "draft"` reports `refused:draft_pack`. A stored version never
changes: new content requires the pack author to bump `pack_version` in
`meta.toml` — a same-version content change reports `refused:version_regressed`
(CAT-I9). `approval.toml` in the private tree must name the combined content
hash; a mismatch refuses before the sandbox runs (CAT-PT7). Directory names
starting with `_` are test fixtures and are always skipped.

### validate-sandbox

Runs the sandbox fill for one slug against the latest stored version: the
reference answers the samples, curated hidden inputs and generated inputs
inside the judge's sandbox daemon, the pack's comparator checks every answer,
and the version is stamped `sandbox_validated_at`. Requires a configured
`PackRunner`; without one the command reports `SBX-07` and exits 2. A version
that is already stamped reports `already_validated`; a changed private tree
reports `private_tree_changed`.

### publish / unpublish

`publish <slug>` pins the latest sandbox-validated version (or `--version <n>`
explicitly) and marks the problem `published`. The database trigger is the
gate: the version must be sandbox-validated and carry 2 to 5 examples, exactly
four hints and at least one concept tag — a refusal prints the trigger's own
check text. `unpublish <slug>` sets the state back to `unpublished` and stamps
`unpublished_at`; it keeps `published_version` as history and is idempotent —
a second run reports `already_unpublished` and writes no event.

### list

Prints `slug state version` for every catalogue problem (`-` when no version
is pinned), or one JSON object per line with `--json`.

### seed-dev / seed-demo

Both commands share one path. `seed-dev --static-only` and `seed-demo` scan the
pack trees, import every *eligible* pack (published status with a private
part) and skip drafts and incomplete packs silently; when nothing is eligible
they print `no eligible packs` and exit 0. `seed-demo` additionally publishes
each imported problem's latest validated version, so it needs the sandbox
runner. Both require `--private-root`. Until the starter packs are approved
and published, a seed run imports nothing — that is the intended behaviour,
not a fault.

## Retired values and rotation (C40)

`<private-root>/retired-values.toml` records `[[retired]]` hashes of hidden
values that were ever exposed (for example in public git history). At sandbox
import, generated and curated hidden values are checked against the retired
list; a slug whose hidden values collide with a retired hash needs a
`[[rotated]]` record — new generator seed and curated set — before its import
proceeds (CAT-PT8, CAT-PT13). Rotation is a human task: change the generator
seed (and any colliding curated inputs), record the rotation, and re-run
`validate-sandbox`.

## Shaped packs and rotation (catalogue-quality-overhaul, D13)

A pack with a `[shape]` table in its private `generator.toml` gets only valid inputs for its
generated hidden tests, ghost hunt, shrinking and benchmark. The importer stores the shape with
the schema and never stores the seed. The judge and importer that understand shapes must be
deployed before a shaped pack is imported.

Rotation rule (`SHP-06`, CQO-61): a shaped pack needs a `[[rotated]]` record in
`<private-root>/retired-values.toml` for its slug and its `pack_version`. The validator reads that
file from the private repository that holds the pack folder (`<private-root>/packs/<slug>`). If it
cannot find a private root, it skips the rule and reports `shape-rotation` as skipped. Read the
`skipped` list in the report. An empty error list with a skipped rotation check is not a pass.

Steps for each migrated pack:

1. Add `[shape]` and a new seed to the private `generator.toml` (`SHP-01`, `SHP-02`).
2. Rewrite the statement so it says the input is always valid. Remove the Notes about broken input.
3. Make every sample, curated hidden case and known-ghost input follow the shape (`SHP-03`, `SHP-04`, `SHP-05`).
4. Retire the old hidden values and add the `[[rotated]]` record for the new version.
5. Bump `pack_version` by one from the version now in production.
6. Run assembled validation with `--deny-warnings`, the sandbox fill and the other batch gates.
7. Brighton approves the batch and imports. Agents never write approval records or import.

The shape table and the plain statement sentence for each kind are in
`docs/catalogue-audit/encodings.md`.

## A typical dry run

```text
counterspell-catalogue import --dry-run --packs packs --private-root <checkout>
```

prints one report line per discovered pack plus one per orphan private
directory, writes nothing, and exits 0 only when every pack would be created
or unchanged.

## Approving a corrected batch (catalogue-quality-overhaul, T21c)

Every edit to a pack changes its content hash, so its approval record no longer matches and the
importer refuses it (`approval_mismatch`). That refusal protects production until Brighton
approves the new hash. Agents never write approval records. Brighton runs one script per batch.

**What the script checks.** `scripts/pack-approve-batch.sh <batch>` reads the pack list for the
batch from `docs/catalogue-audit/batches.toml` and, for each pack:

1. checks the layout with `scripts/pack-assemble.sh` (no private file in the public tree, no links);
2. refuses when either checkout has uncommitted, untracked or **ignored** files for that pack
   (`git status --porcelain --ignored` under the pack paths; the approval record is left out);
3. recomputes the combined content hash and the evidence hash (see below) from the committed files;
4. refuses unless a `validator`, `sandbox`, `oracle` and `review` report exists for that exact pair
   of hashes, each with `result = "pass"`.

If any pack is refused, nothing is written. If all pass, it writes one record per pack into the
**private** checkout and prints the `git` command that commits them. Both refs (default `HEAD`) are
resolved to commit ids once at the start, and every read (the version, both hashes, the clean
check) uses those ids, so the version and the hashes always come from the same commit. It does not commit, push or
import anything. The printed output holds slugs, versions and the first 12 characters of each
hash. It never prints a hidden value.

**Which hash.** The record must name the hash the importer checks (`check_approval`). That is
the SHA-256 over the sorted `<tree>/<path>\0<sha256 of the file>\n` lines of each pack's
top-level files plus `reference/` and `incorrect/`, without the record itself and without
`fixtures/`. It is computed from git blobs by `scripts/pack-content-hash-git.py`. The manifest hash
that `pack-assemble.sh` prints also covers `fixtures/`, so it is a different number and is not
used for the record. `pack-assemble.sh` still runs as the layout check.

**Evidence hash.** A report names a second hash, `evidence_sha256`: the same form over every
committed file of the pack in both checkouts, `fixtures/` and dotfiles included, still without the
record. The importer does not read `fixtures/`, but the four-language fixture gate does, so a fixture
change must make the old reports stale. The approver therefore refuses a report unless both the
content hash and the evidence hash match the committed pack. `scripts/pack-report-stamp.sh hashes
<slug>` prints the two hashes (content first, evidence second).

**Reports.** A report is one small file per pack and kind, `<slug>.<kind>.toml`, with `slug`,
`kind`, `result`, `content_sha256`, `evidence_sha256`, `recorded_at` and a `summary` of counts and
plain words. The
default folder is `target/pack-reports/<batch>/` in the public checkout (git ignores it). They are
written by `scripts/pack-report-stamp.sh` after the gate ran on the committed pack:

```text
scripts/pack-report-stamp.sh stamp target/pack-reports/batch-01 <slug> <validator|sandbox|oracle|review> <pass|fail> "<counts only>"
scripts/pack-report-stamp.sh hash <slug>
scripts/pack-report-stamp.sh hashes <slug>
```

A stamp is refused when the pack has uncommitted changes. If any file of the pack changes
afterwards (a hint, a reference, a fixture), its old reports no longer match and the approver
refuses them as stale. A report written before evidence hashes existed has no `evidence_sha256`
and is stale too. Run the gates again and stamp again.

**The command.** From the public checkout, with `COUNTERSPELL_PACKS_PRIVATE_ROOT` set (the scripts
are executable; `bash scripts/pack-approve-batch.sh ...` works the same where the file mode is not kept):

```text
scripts/pack-approve-batch.sh batch-01 --dry-run
scripts/pack-approve-batch.sh batch-01
```

The first run checks everything and writes nothing. Run the second only when the first reports
`ready` for every pack. It then prints the commit command, in this shape:

```text
git -C <private-root> add packs/<slug>/approval.toml ...
git -C <private-root> commit -m 'catalogue-quality-overhaul: approve batch-01 (10 packs)' -m 'Approved by Brighton' -- packs/<slug>/approval.toml ...
```

Options: `--reports-dir`, `--public-ref` and `--private-ref` (a reviewed commit other than `HEAD`),
`--approved-by`, and `--waive-oracle`. The independent oracle runner (T51) does not exist yet, so
no `oracle` report can exist. `--waive-oracle` is Brighton's explicit decision to approve without
it; the script says so in its output. Without the flag the script keeps the `oracle` requirement.

**Tests.** `scripts/tests/pack-approve-batch-test.sh` builds throw-away repositories with invented
packs and a fake reports folder. It never touches the real packs or the real private repository.
