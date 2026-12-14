#!/usr/bin/env bash
# Writes the approval records for one batch of corrected packs (catalogue-quality-overhaul T21c;
# CQO-3, CQO-41, CQO-46). BRIGHTON RUNS THIS. Agents never do: the hooks stop them.
#
# Usage:
#   scripts/pack-approve-batch.sh <batch> [options]
#
# Options:
#   --reports-dir <dir>   where the gate reports are (default target/pack-reports/<batch>)
#   --batches-file <file> the batch lists (default docs/catalogue-audit/batches.toml)
#   --public-root <dir>   the public checkout (default: the repository of this script)
#   --private-root <dir>  the private checkout (default $COUNTERSPELL_PACKS_PRIVATE_ROOT)
#   --public-ref <ref>    the public commit that was reviewed (default HEAD)
#   --private-ref <ref>   the private commit that was reviewed (default HEAD)
#   --approved-by <name>  recorded in each record (default Brighton)
#   --waive-oracle        accept a batch without oracle reports. The independent oracle runner
#                         does not exist yet (T51); this flag is your explicit decision to go
#                         without it. It is printed in the result.
#   --dry-run             run every check and print the result, write nothing
#
# For every pack in the batch it:
#   1. checks the layout with pack-assemble.sh (no private file in the public tree, no links);
#   2. refuses when either tree has uncommitted changes for the pack;
#   3. recomputes the content hash the importer checks and the evidence hash over every committed
#      file of the pack (see pack-report-stamp.sh);
#   4. refuses unless a validator, sandbox, oracle and review report exists for that exact pair of
#      hashes, each with result = "pass" (reports come from pack-report-stamp.sh). A report with no
#      evidence hash, or one stamped before a fixture changed, is stale.
# If any pack is refused, nothing is written. Otherwise it writes one record per pack into the
# private tree, and prints the git command that commits them. It never commits, pushes or imports.
#
# Output holds slugs, versions and the first 12 characters of each hash. No hidden value.
#
# Exit codes: 0 done, 1 a pack was refused, 2 usage, 4 a tree, file or ref is missing.
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$script_dir/.."
stamp="$script_dir/pack-report-stamp.sh"

die() {
    local code="$1"
    shift
    printf 'pack-approve-batch: %s\n' "$*" >&2
    exit "$code"
}

[[ $# -ge 1 ]] || die 2 "usage: pack-approve-batch.sh <batch> [--reports-dir D] [--waive-oracle] [--dry-run] ..."
batch="$1"
shift
[[ "$batch" =~ ^[a-z0-9][a-z0-9-]*$ ]] || die 2 "the batch name must be lowercase letters, digits and hyphens"

reports_dir=""
batches_file="$repo_root/docs/catalogue-audit/batches.toml"
public_root="$repo_root"
private_root="${COUNTERSPELL_PACKS_PRIVATE_ROOT:-}"
public_ref="HEAD"
private_ref="HEAD"
approved_by="Brighton"
waive_oracle=0
dry_run=0
while [[ $# -gt 0 ]]; do
    case "$1" in
        --reports-dir) [[ $# -ge 2 ]] || die 2 "--reports-dir needs a value"; reports_dir="$2"; shift 2 ;;
        --batches-file) [[ $# -ge 2 ]] || die 2 "--batches-file needs a value"; batches_file="$2"; shift 2 ;;
        --public-root) [[ $# -ge 2 ]] || die 2 "--public-root needs a value"; public_root="$2"; shift 2 ;;
        --private-root) [[ $# -ge 2 ]] || die 2 "--private-root needs a value"; private_root="$2"; shift 2 ;;
        --public-ref) [[ $# -ge 2 ]] || die 2 "--public-ref needs a value"; public_ref="$2"; shift 2 ;;
        --private-ref) [[ $# -ge 2 ]] || die 2 "--private-ref needs a value"; private_ref="$2"; shift 2 ;;
        --approved-by) [[ $# -ge 2 ]] || die 2 "--approved-by needs a value"; approved_by="$2"; shift 2 ;;
        --waive-oracle) waive_oracle=1; shift ;;
        --dry-run) dry_run=1; shift ;;
        *) die 2 "unknown option $1" ;;
    esac
done

[[ -n "$private_root" ]] || die 2 "set --private-root or COUNTERSPELL_PACKS_PRIVATE_ROOT"
[[ "$approved_by" =~ ^[A-Za-z][A-Za-z\ .-]{0,39}$ ]] || die 2 "--approved-by must be a plain name"
[[ -f "$batches_file" ]] || die 4 "the batches file is missing"
[[ -d "$public_root/packs" ]] || die 4 "the public tree is missing"
[[ -d "$private_root/packs" ]] || die 4 "the private tree is missing"
[[ -n "$reports_dir" ]] || reports_dir="$public_root/target/pack-reports/$batch"
[[ -d "$reports_dir" ]] || die 4 "the reports folder is missing: $reports_dir"

# The slugs of the batch, one per line.
slugs="$(python3 - "$batches_file" "$batch" <<'PY'
import re
import sys
import tomllib

path, batch = sys.argv[1], sys.argv[2]
with open(path, "rb") as handle:
    data = tomllib.load(handle)
packs = data.get("batch", {}).get(batch, {}).get("packs")
if not isinstance(packs, list) or not packs:
    sys.exit(3)
for slug in packs:
    if not isinstance(slug, str) or not re.fullmatch(r"[a-z0-9][a-z0-9-]*", slug):
        sys.exit(3)
    print(slug)
PY
)" || die 2 "the batch is not listed in the batches file, or lists a bad slug"

export PACK_PUBLIC_ROOT="$public_root" PACK_PRIVATE_ROOT="$private_root"

scratch="$(mktemp -d)"
trap 'rm -rf -- "$scratch"' EXIT
export PACK_ASSEMBLY_ROOT="$scratch/assembly"

# Resolve both refs to commit ids once. Every later read (the version, the hashes, the stamp
# script) uses these ids, so a branch that moves while this runs cannot mix two commits.
public_commit="$(git -C "$public_root" rev-parse --verify --quiet "$public_ref^{commit}")" \
    || die 4 "the public ref is not a commit"
[[ "$public_commit" =~ ^[0-9a-f]{40}$ ]] || die 4 "the public commit is not a 40-character id"
private_commit="$(git -C "$private_root" rev-parse --verify --quiet "$private_ref^{commit}")" \
    || die 4 "the private ref is not a commit"
[[ "$private_commit" =~ ^[0-9a-f]{40}$ ]] || die 4 "the private commit is not a 40-character id"
export PACK_PUBLIC_REF="$public_commit" PACK_PRIVATE_REF="$private_commit"
when="${PACK_APPROVE_DATE:-$(date +%F)}"

# Reads every field of one report in a single pass. Prints five lines: slug, kind, result,
# content_sha256, evidence_sha256. A field that is missing, not a string or not on one line is an
# empty line. A file that cannot be read or parsed gives five empty lines.
report_fields() {
    python3 - "$1" <<'PY'
import sys
import tomllib

names = ("slug", "kind", "result", "content_sha256", "evidence_sha256")
try:
    with open(sys.argv[1], "rb") as handle:
        data = tomllib.load(handle)
except (OSError, tomllib.TOMLDecodeError):
    data = {}
for name in names:
    value = data.get(name)
    if not isinstance(value, str) or "\n" in value or "\r" in value:
        value = ""
    print(value)
PY
}

refused=0
declare -A versions hashes
order=()
kinds=(validator sandbox oracle review)

while IFS= read -r slug; do
    order+=("$slug")
    reasons=()

    if ! bash "$script_dir/pack-assemble.sh" "$slug" "$public_root" "$private_root" > /dev/null 2> "$scratch/assemble.err"; then
        reasons+=("layout check failed ($(tr -d '\n' < "$scratch/assemble.err" | cut -c1-120))")
    fi

    version="$(git -C "$public_root" show "$public_commit:packs/$slug/meta.toml" 2>/dev/null | python3 -c '
import sys
import tomllib

try:
    value = tomllib.loads(sys.stdin.read()).get("pack_version")
except tomllib.TOMLDecodeError:
    sys.exit(1)
if not isinstance(value, int) or isinstance(value, bool) or value < 1:
    sys.exit(1)
print(value)
')" || version=""
    [[ -n "$version" ]] || reasons+=("meta.toml has no readable pack_version at the public ref")

    hash=""
    evidence=""
    if hashes="$(bash "$stamp" hashes "$slug" 2> "$scratch/hash.err")"; then
        hash="${hashes%%$'\n'*}"
        evidence="${hashes#*$'\n'}"
        # Uncommitted, untracked and ignored files count (the record itself is left out: this
        # script writes it, and it is not part of either hash).
        if ! bash "$stamp" clean "$slug" > /dev/null 2>&1; then
            reasons+=("uncommitted, untracked or ignored files in a pack tree")
        fi
    else
        reasons+=("could not compute the hash ($(tr -d '\n' < "$scratch/hash.err" | cut -c1-120))")
        hash=""
    fi

    if [[ -n "$hash" ]]; then
        for kind in "${kinds[@]}"; do
            if [[ "$kind" == oracle && "$waive_oracle" -eq 1 ]]; then
                continue
            fi
            file="$reports_dir/$slug.$kind.toml"
            if [[ ! -f "$file" ]]; then
                reasons+=("$kind report missing")
                continue
            fi
            mapfile -t fields < <(report_fields "$file")
            report_slug="${fields[0]:-}"
            report_kind="${fields[1]:-}"
            report_result="${fields[2]:-}"
            report_hash="${fields[3]:-}"
            report_evidence="${fields[4]:-}"
            if [[ "$report_slug" != "$slug" || "$report_kind" != "$kind" ]]; then
                reasons+=("$kind report is for another pack or kind")
            elif [[ "$report_hash" != "$hash" ]]; then
                reasons+=("$kind report is stale (hash differs)")
            elif [[ "$report_evidence" != "$evidence" ]]; then
                reasons+=("$kind report is stale (a file of the pack, such as a fixture, changed since the gate ran, or the report has no evidence hash)")
            elif [[ "$report_result" != pass ]]; then
                reasons+=("$kind report did not pass")
            fi
        done
    fi

    if [[ "${#reasons[@]}" -gt 0 ]]; then
        refused=$((refused + 1))
        printf 'REFUSED %s: ' "$slug"
        joined=$(printf '%s;' "${reasons[@]}")
        printf '%s\n' "${joined%;}"
    else
        versions["$slug"]="$version"
        hashes["$slug"]="$hash"
        printf 'ready   %s v%s %s\n' "$slug" "$version" "${hash:0:12}"
    fi
done <<< "$slugs"

if [[ "$refused" -gt 0 ]]; then
    printf '%s of %s packs refused; nothing was written.\n' "$refused" "${#order[@]}" >&2
    exit 1
fi

if [[ "$dry_run" -eq 1 ]]; then
    printf 'dry run: %s packs would be approved; nothing was written.\n' "${#order[@]}"
    exit 0
fi

paths=()
for slug in "${order[@]}"; do
    target="$private_root/packs/$slug/approval.toml"
    {
        printf 'slug = "%s"\n' "$slug"
        printf 'pack_version = %s\n' "${versions[$slug]}"
        printf 'content_sha256 = "%s"\n' "${hashes[$slug]}"
        printf 'public_commit = "%s"\n' "$public_commit"
        printf 'approved_by = "%s"\n' "$approved_by"
        printf 'approved_at = "%s"\n' "$when"
    } > "$target"
    paths+=("packs/$slug/approval.toml")
done

printf 'wrote %s records into the private tree.' "${#order[@]}"
if [[ "$waive_oracle" -eq 1 ]]; then
    printf ' Oracle reports were waived by --waive-oracle.'
fi
printf '\n\nCommit them with:\n\n'
printf '  git -C %q add' "$private_root"
printf ' %q' "${paths[@]}"
printf '\n  git -C %q commit -m '"'%s'"' -m '"'%s'"' --' "$private_root" "catalogue-quality-overhaul: approve $batch (${#order[@]} packs)" "Approved by $approved_by"
printf ' %q' "${paths[@]}"
printf '\n\nThis script did not commit, push or import anything.\n'
