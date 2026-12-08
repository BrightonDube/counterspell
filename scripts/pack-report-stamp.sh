#!/usr/bin/env bash
# Records one gate result for one pack, keyed by the pack's content hash
# (catalogue-quality-overhaul T21c; CQO-41, CQO-46).
#
# Usage:
#   scripts/pack-report-stamp.sh hash  <slug>
#       Prints the importer's combined content hash of the pack as committed (see below).
#   scripts/pack-report-stamp.sh hashes <slug>
#       Prints two lines: the content hash, then the evidence hash (see below).
#   scripts/pack-report-stamp.sh clean <slug>
#       Exits 0 when neither tree has uncommitted, untracked or ignored files for the pack, else 3.
#   scripts/pack-report-stamp.sh stamp <reports-dir> <slug> <kind> <pass|fail> <summary>
#       Writes <reports-dir>/<slug>.<kind>.toml. <kind> is validator, sandbox, oracle or review.
#       <summary> is counts and plain words only (letters, digits, spaces and , . : ; ( ) / + = -).
#
# The hash is the one the importer checks (`check_approval`): SHA-256 over the sorted
# "<tree>/<path>\0<sha256 of the file>\n" lines of the top-level files plus `reference/` and
# `incorrect/`, read from git blobs, with the approval record left out. It is NOT the manifest
# hash printed by pack-assemble.sh, which also covers `fixtures/` and working-tree bytes.
# The approval record names this hash.
#
# A report also names a second hash, `evidence_sha256`: the same form over EVERY committed file of
# the pack in both trees, `fixtures/` included, still without the approval record. The importer does
# not read `fixtures/`, but the four-language fixture gate does, so a report must go stale when a
# fixture changes. The approver refuses a report unless both hashes match the committed pack.
#
# A stamp is refused when the pack has uncommitted, untracked or ignored files in either tree, so a
# report always names a committed state. Both refs are resolved to commit ids once, at the start.
# Reports hold no hidden value: only the slug, the kind, the result,
# the hash, the date and the summary.
#
# Roots and refs come from the environment (defaults in brackets):
#   PACK_PUBLIC_ROOT  [the repository root of this script]
#   PACK_PRIVATE_ROOT [$COUNTERSPELL_PACKS_PRIVATE_ROOT, else ../counterspell-packs-private]
#   PACK_PUBLIC_REF, PACK_PRIVATE_REF [HEAD]
#   PACK_STAMP_DATE   [today, YYYY-MM-DD]
#
# Exit codes: 0 done, 2 usage, 3 refused (dirty tree, bad value), 4 a tree or ref is missing.
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
public_root="${PACK_PUBLIC_ROOT:-$script_dir/..}"
private_root="${PACK_PRIVATE_ROOT:-${COUNTERSPELL_PACKS_PRIVATE_ROOT:-$script_dir/../../counterspell-packs-private}}"
public_ref="${PACK_PUBLIC_REF:-HEAD}"
private_ref="${PACK_PRIVATE_REF:-HEAD}"

readonly KINDS=(validator sandbox oracle review)

die() {
    local code="$1"
    shift
    printf 'pack-report-stamp: %s\n' "$*" >&2
    exit "$code"
}

check_slug() {
    [[ "$1" =~ ^[a-z0-9][a-z0-9-]*$ ]] || die 2 "the slug must be lowercase letters, digits and hyphens"
}

# Resolves both refs to commit ids, once per run. Every later git read uses these ids, so the
# clean check, the hashes and the stamp all describe the same commits even if a branch moves.
public_sha=""
private_sha=""
resolve_refs() {
    [[ -n "$public_sha" ]] && return 0
    public_sha="$(git -C "$public_root" rev-parse --verify --quiet "$public_ref^{commit}")" \
        || die 4 "the public ref is not a commit"
    private_sha="$(git -C "$private_root" rev-parse --verify --quiet "$private_ref^{commit}")" \
        || die 4 "the private ref is not a commit"
}

# Refuses when either tree has uncommitted, untracked or ignored files for the pack. Ignored files
# count: the gates read them, but a reviewer of the commit never sees them.
check_clean() {
    local slug="$1" tree root sha
    resolve_refs
    for tree in public private; do
        if [[ "$tree" == public ]]; then root="$public_root"; sha="$public_sha"; else root="$private_root"; sha="$private_sha"; fi
        [[ -d "$root/packs/$slug" ]] || die 4 "the $tree tree for $slug is missing"
        if ! git -C "$root" diff --quiet "$sha" -- "packs/$slug" ":(exclude)packs/$slug/approval.toml" 2>/dev/null; then
            die 3 "the $tree tree for $slug has uncommitted changes; commit first"
        fi
        if [[ -n "$(git -C "$root" status --porcelain --ignored --untracked-files=all -- "packs/$slug" ":(exclude)packs/$slug/approval.toml")" ]]; then
            die 3 "the $tree tree for $slug has untracked or ignored files; commit or remove them first"
        fi
    done
}

content_hash() {
    local slug="$1"
    resolve_refs
    python3 "$script_dir/pack-content-hash-git.py" \
        "$public_root" "$public_sha" "packs/" "$private_root" "$private_sha" "packs/" "$slug" "$@" \
        || die 4 "could not compute the content hash for $slug"
}

cmd_hash() {
    [[ $# -eq 1 ]] || die 2 "usage: pack-report-stamp.sh hash <slug>"
    check_slug "$1"
    content_hash "$1"
}

cmd_hashes() {
    [[ $# -eq 1 ]] || die 2 "usage: pack-report-stamp.sh hashes <slug>"
    check_slug "$1"
    content_hash "$1" --evidence
}

cmd_clean() {
    [[ $# -eq 1 ]] || die 2 "usage: pack-report-stamp.sh clean <slug>"
    check_slug "$1"
    check_clean "$1"
}

cmd_stamp() {
    [[ $# -ge 5 ]] || die 2 "usage: pack-report-stamp.sh stamp <reports-dir> <slug> <kind> <pass|fail> <summary>"
    local reports_dir="$1" slug="$2" kind="$3" result="$4"
    shift 4
    local summary="$*"
    check_slug "$slug"
    local known=0 candidate
    for candidate in "${KINDS[@]}"; do
        [[ "$candidate" == "$kind" ]] && known=1
    done
    [[ "$known" -eq 1 ]] || die 2 "the kind must be validator, sandbox, oracle or review"
    [[ "$result" == pass || "$result" == fail ]] || die 2 "the result must be pass or fail"
    if [[ ! "$summary" =~ ^[A-Za-z0-9\ ,.:\;\(\)/+=-]{0,200}$ ]]; then
        die 3 "the summary may hold counts and plain words only"
    fi
    check_clean "$slug"
    local hash evidence both
    both="$(content_hash "$slug" --evidence)"
    hash="${both%%$'\n'*}"
    evidence="${both#*$'\n'}"
    local when="${PACK_STAMP_DATE:-$(date +%F)}"
    mkdir -p -- "$reports_dir"
    {
        printf 'slug = "%s"\n' "$slug"
        printf 'kind = "%s"\n' "$kind"
        printf 'result = "%s"\n' "$result"
        printf 'content_sha256 = "%s"\n' "$hash"
        printf 'evidence_sha256 = "%s"\n' "$evidence"
        printf 'recorded_at = "%s"\n' "$when"
        printf 'summary = "%s"\n' "$summary"
    } > "$reports_dir/$slug.$kind.toml"
    printf 'stamped %s %s %s %s\n' "$slug" "$kind" "$result" "${hash:0:12}"
}

[[ $# -ge 1 ]] || die 2 "usage: pack-report-stamp.sh hash|stamp ..."
command="$1"
shift
case "$command" in
    hash) cmd_hash "$@" ;;
    hashes) cmd_hashes "$@" ;;
    clean) cmd_clean "$@" ;;
    stamp) cmd_stamp "$@" ;;
    *) die 2 "unknown command; use hash, hashes, clean or stamp" ;;
esac
