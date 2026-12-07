#!/usr/bin/env bash
# Behaviour tests for scripts/pack-approve-batch.sh and scripts/pack-report-stamp.sh
# (catalogue-quality-overhaul T21c; CQO-3, CQO-41, CQO-46).
#
# Every case builds two small throw-away git repositories (a public and a private tree) and a
# fake reports folder under a temporary directory, with invented packs and invented values.
# Nothing touches the real packs, the real private repository or any real approval record, and
# nothing pushes or uses the network.
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
approve="$script_dir/../pack-approve-batch.sh"
stamp="$script_dir/../pack-report-stamp.sh"

# A fixed canary standing in for hidden data. It must never reach any output or any record.
readonly CANARY="CANARY-HIDDEN-cqo"

tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT

passed=0
failed=0
pass() { passed=$((passed + 1)); }
fail() { failed=$((failed + 1)); printf 'FAIL: %s\n' "$*" >&2; }

git_in() {
    local dir="$1"
    shift
    git -C "$dir" -c user.name=Fixture -c user.email=fixture@example.invalid -c commit.gpgsign=false \
        -c core.hooksPath=/dev/null "$@"
}

# Builds a world: a public repo, a private repo, a batches file. Packs are demo-a and demo-b.
make_world() {
    local name="$1"
    local root="$tmp/$name"
    local public="$root/public" private="$root/private"
    local slug
    mkdir -p "$public" "$private"
    git -C "$public" init -q
    git -C "$private" init -q
    for slug in demo-a demo-b; do
        mkdir -p "$public/packs/$slug/fixtures/python" "$private/packs/$slug/reference" "$private/packs/$slug/incorrect"
        printf '# Demo %s\n' "$slug" > "$public/packs/$slug/problem.md"
        printf 'slug = "%s"\nstatus = "published"\npack_version = 2\n' "$slug" > "$public/packs/$slug/meta.toml"
        printf '[[hint]]\nrung = 1\ntext = "Look at the input."\n' > "$public/packs/$slug/hints.toml"
        printf 'def solve(values):\n    return 0\n' > "$public/packs/$slug/fixtures/python/known_correct.py"
        printf 'def solve(values):\n    return len(values)\n' > "$private/packs/$slug/reference/solution.py"
        printf 'def solve(values):\n    return 1\n' > "$private/packs/$slug/incorrect/wrong.py"
        printf '[[case]]\ninput = [[1]]\nexpected = "%s"\nwhy = "canary"\n' "$CANARY" > "$private/packs/$slug/hidden.toml"
        printf 'seed = 7\nhidden_count = 3\n' > "$private/packs/$slug/generator.toml"
    done
    git_in "$public" add packs
    git_in "$public" commit -q -m "fixture public"
    git_in "$private" add packs
    git_in "$private" commit -q -m "fixture private"
    mkdir -p "$root/docs"
    cat > "$root/batches.toml" <<'TOML'
[batch.demo-batch]
packs = ["demo-a", "demo-b"]
TOML
    mkdir -p "$root/reports"
}

# Stamps the four reports for one slug in a world. $3 is the list of kinds (default all four).
stamp_reports() {
    local name="$1" slug="$2"
    local kinds="${3:-validator sandbox oracle review}"
    local kind
    for kind in $kinds; do
        PACK_PUBLIC_ROOT="$tmp/$name/public" PACK_PRIVATE_ROOT="$tmp/$name/private" PACK_STAMP_DATE=2026-12-08 \
            "$stamp" stamp "$tmp/$name/reports" "$slug" "$kind" pass "0 errors, 0 warnings" > /dev/null
    done
}

# Runs the approver. Sets $status, $out and $err. Extra arguments are passed through.
run_approve() {
    local name="$1"
    shift
    status=0
    out="$("$approve" demo-batch --public-root "$tmp/$name/public" --private-root "$tmp/$name/private" \
        --batches-file "$tmp/$name/batches.toml" --reports-dir "$tmp/$name/reports" "$@" 2> "$tmp/$name.err")" || status=$?
    err="$(cat "$tmp/$name.err")"
}

# The record sits in the private tree: $tmp/<name>/private/packs/<slug>/approval.toml.
private_record() { printf '%s/%s/private/packs/%s/approval.toml' "$tmp" "$1" "$2"; }

# Hand-written expected hash: SHA-256 over sorted "<tree>/<path>\0<sha256(file)>\n" lines of the
# top-level files plus reference/ and incorrect/, excluding the record and fixtures/. Written here
# in Python from the fixture files themselves, apart from the scripts under test.
expected_hash() {
    python3 - "$tmp/$1/public/packs/$2" "$tmp/$1/private/packs/$2" <<'PY'
import hashlib
import os
import sys

entries = {}
for prefix, base in (("public", sys.argv[1]), ("private", sys.argv[2])):
    for name in sorted(os.listdir(base)):
        path = os.path.join(base, name)
        if os.path.isfile(path) and name != "approval.toml":
            entries[f"{prefix}/{name}"] = hashlib.sha256(open(path, "rb").read()).hexdigest()
        elif os.path.isdir(path) and name in ("reference", "incorrect"):
            for inner in sorted(os.listdir(path)):
                entries[f"{prefix}/{name}/{inner}"] = hashlib.sha256(open(os.path.join(path, inner), "rb").read()).hexdigest()
canon = b"".join(f"{p}\0{entries[p]}\n".encode() for p in sorted(entries))
print(hashlib.sha256(canon).hexdigest())
PY
}

# Hand-written expected evidence hash: the same canonical form over EVERY file of the pack in both
# trees (fixtures and dotfiles included), without the record.
expected_evidence() {
    python3 - "$tmp/$1/public/packs/$2" "$tmp/$1/private/packs/$2" <<'PY'
import hashlib
import os
import sys

entries = {}
for prefix, base in (("public", sys.argv[1]), ("private", sys.argv[2])):
    for root, _dirs, files in os.walk(base):
        for name in files:
            full = os.path.join(root, name)
            rel = os.path.relpath(full, base).replace(os.sep, "/")
            if rel == "approval.toml":
                continue
            entries[f"{prefix}/{rel}"] = hashlib.sha256(open(full, "rb").read()).hexdigest()
canon = b"".join(f"{p}\0{entries[p]}\n".encode() for p in sorted(entries))
print(hashlib.sha256(canon).hexdigest())
PY
}

# Case 1: all reports present and fresh. Both records are written with the right fields.
make_world happy
stamp_reports happy demo-a
stamp_reports happy demo-b
run_approve happy
public_head="$(git -C "$tmp/happy/public" rev-parse HEAD)"
if [[ "$status" -eq 0 ]]; then pass; else fail "happy path: status $status, err '$err'"; fi
for slug in demo-a demo-b; do
    file="$(private_record happy "$slug")"
    if [[ -f "$file" ]]; then pass; else fail "happy path: no record for $slug"; continue; fi
    want_hash="$(expected_hash happy "$slug")"
    expected_text="slug = \"$slug\"
pack_version = 2
content_sha256 = \"$want_hash\"
public_commit = \"$public_head\"
approved_by = \"Brighton\"
approved_at = \"$(date +%F)\""
    if [[ "$(cat "$file")" == "$expected_text" ]]; then pass; else fail "happy path: record for $slug differs from the expected text"; fi
done

# Case 2: the printed commit command names both records and keeps the approval phrase.
if [[ "$out" == *"packs/demo-a/approval.toml"* && "$out" == *"packs/demo-b/approval.toml"* \
    && "$out" == *"Approved by Brighton"* && "$out" == *"commit"* ]]; then
    pass
else
    fail "the commit command is missing a path or the approval phrase"
fi

# Case 3: no hidden value reaches stdout, stderr or a record.
leak=0
[[ "$out$err" == *"$CANARY"* ]] && leak=1
for slug in demo-a demo-b; do
    grep -q "$CANARY" "$(private_record happy "$slug")" && leak=1
done
if [[ "$leak" -eq 0 ]]; then pass; else fail "a canary leaked into output or a record"; fi

# Case 4: the script did not commit anything.
if [[ "$(git -C "$tmp/happy/private" rev-list --count HEAD)" -eq 1 ]]; then pass; else fail "the script committed"; fi

# Case 5: a missing oracle report refuses the batch, and nothing is written.
make_world nooracle
stamp_reports nooracle demo-a "validator sandbox review"
stamp_reports nooracle demo-b
run_approve nooracle
if [[ "$status" -eq 1 && "$out" == *"REFUSED demo-a"* && "$out" == *"oracle report missing"* \
    && ! -e "$(private_record nooracle demo-a)" && ! -e "$(private_record nooracle demo-b)" ]]; then
    pass
else
    fail "missing oracle: status $status, out '$out'"
fi

# Case 6: --waive-oracle accepts that batch and says so.
run_approve nooracle --waive-oracle
if [[ "$status" -eq 0 && "$out" == *"waived"* && -f "$(private_record nooracle demo-a)" ]]; then
    pass
else
    fail "waived oracle: status $status, out '$out', err '$err'"
fi

# Case 7: a report stamped before the pack changed is stale, and nothing is written (all or nothing).
make_world stale
stamp_reports stale demo-a
stamp_reports stale demo-b
printf 'def solve(values):\n    return 2\n' > "$tmp/stale/private/packs/demo-b/reference/solution.py"
git_in "$tmp/stale/private" add packs
git_in "$tmp/stale/private" commit -q -m "change the reference"
run_approve stale
if [[ "$status" -eq 1 && "$out" == *"REFUSED demo-b"* && "$out" == *"stale"* && "$out" != *"REFUSED demo-a"* \
    && ! -e "$(private_record stale demo-a)" && ! -e "$(private_record stale demo-b)" ]]; then
    pass
else
    fail "stale report: status $status, out '$out'"
fi

# Case 8: a report with result = "fail" refuses the pack.
make_world failing
stamp_reports failing demo-a
stamp_reports failing demo-b "validator sandbox oracle"
PACK_PUBLIC_ROOT="$tmp/failing/public" PACK_PRIVATE_ROOT="$tmp/failing/private" \
    "$stamp" stamp "$tmp/failing/reports" demo-b review fail "2 majors open" > /dev/null
run_approve failing
if [[ "$status" -eq 1 && "$out" == *"REFUSED demo-b"* && "$out" == *"review report did not pass"* \
    && ! -e "$(private_record failing demo-a)" ]]; then
    pass
else
    fail "failing report: status $status, out '$out'"
fi

# Case 9: a report written for another pack is refused even when the hash matches in shape.
make_world swapped
stamp_reports swapped demo-a
stamp_reports swapped demo-b
cp "$tmp/swapped/reports/demo-a.sandbox.toml" "$tmp/swapped/reports/demo-b.sandbox.toml"
run_approve swapped
if [[ "$status" -eq 1 && "$out" == *"REFUSED demo-b"* && "$out" == *"another pack or kind"* ]]; then
    pass
else
    fail "swapped report: status $status, out '$out'"
fi

# Case 10: uncommitted changes in a pack refuse it. The stamp command also refuses.
make_world dirty
stamp_reports dirty demo-a
stamp_reports dirty demo-b
printf '# Demo changed\n' > "$tmp/dirty/public/packs/demo-a/problem.md"
run_approve dirty
if [[ "$status" -eq 1 && "$out" == *"REFUSED demo-a"* && "$out" == *"uncommitted"* ]]; then
    pass
else
    fail "dirty tree: status $status, out '$out'"
fi
stamp_status=0
PACK_PUBLIC_ROOT="$tmp/dirty/public" PACK_PRIVATE_ROOT="$tmp/dirty/private" \
    "$stamp" stamp "$tmp/dirty/reports" demo-a validator pass "ok" > /dev/null 2>&1 || stamp_status=$?
if [[ "$stamp_status" -eq 3 ]]; then pass; else fail "stamp on a dirty tree gave status $stamp_status, wanted 3"; fi

# Case 11: --dry-run runs the checks and writes nothing.
make_world dry
stamp_reports dry demo-a
stamp_reports dry demo-b
run_approve dry --dry-run
if [[ "$status" -eq 0 && "$out" == *"dry run"* && ! -e "$(private_record dry demo-a)" ]]; then
    pass
else
    fail "dry run: status $status, out '$out'"
fi

# Case 12: an unknown batch name is a usage error.
status=0
"$approve" nope-batch --public-root "$tmp/happy/public" --private-root "$tmp/happy/private" \
    --batches-file "$tmp/happy/batches.toml" --reports-dir "$tmp/happy/reports" > /dev/null 2>&1 || status=$?
if [[ "$status" -eq 2 ]]; then pass; else fail "unknown batch gave status $status, wanted 2"; fi

# Case 13: a private file in the public tree stops the pack (the layout check of pack-assemble.sh).
make_world layout
printf 'seed = 1\n' > "$tmp/layout/public/packs/demo-a/generator.toml"
git_in "$tmp/layout/public" add packs
git_in "$tmp/layout/public" commit -q -m "misplaced private file"
stamp_reports layout demo-a
stamp_reports layout demo-b
run_approve layout
if [[ "$status" -eq 1 && "$out" == *"REFUSED demo-a"* && "$out" == *"layout check failed"* ]]; then
    pass
else
    fail "layout: status $status, out '$out'"
fi

# Case 14: an existing record is not read or trusted. The hash covers everything except the record,
# so adding a record changes no hash and the reports stay valid.
make_world idem
stamp_reports idem demo-a
stamp_reports idem demo-b
run_approve idem
first_a="$(cat "$(private_record idem demo-a)")"
run_approve idem
if [[ "$status" -eq 0 && "$(cat "$(private_record idem demo-a)")" == "$first_a" ]]; then
    pass
else
    fail "a second run changed the record or failed: status $status"
fi

# Case 15: the stamp refuses a summary that could carry a value, and a bad kind.
status=0
PACK_PUBLIC_ROOT="$tmp/happy/public" PACK_PRIVATE_ROOT="$tmp/happy/private" \
    "$stamp" stamp "$tmp/happy/reports" demo-a validator pass 'expected = "x"; `code`' > /dev/null 2>&1 || status=$?
if [[ "$status" -eq 3 ]]; then pass; else fail "bad summary gave status $status, wanted 3"; fi
status=0
PACK_PUBLIC_ROOT="$tmp/happy/public" PACK_PRIVATE_ROOT="$tmp/happy/private" \
    "$stamp" stamp "$tmp/happy/reports" demo-a linting pass "ok" > /dev/null 2>&1 || status=$?
if [[ "$status" -eq 2 ]]; then pass; else fail "bad kind gave status $status, wanted 2"; fi

# Case 16: the stamp command prints only the slug, kind, result and a 12-character hash prefix.
make_world stampout
line="$(PACK_PUBLIC_ROOT="$tmp/stampout/public" PACK_PRIVATE_ROOT="$tmp/stampout/private" \
    "$stamp" stamp "$tmp/stampout/reports" demo-a sandbox pass "S10 filled, 3 of 3 ghosts")"
want_prefix="$(expected_hash stampout demo-a | cut -c1-12)"
if [[ "$line" == "stamped demo-a sandbox pass $want_prefix" ]]; then pass; else fail "stamp output '$line' wanted prefix $want_prefix"; fi

# Case 17: a report holds both hashes. The evidence hash covers fixtures; the content hash does not.
want_content="$(expected_hash stampout demo-a)"
want_evidence="$(expected_evidence stampout demo-a)"
report="$tmp/stampout/reports/demo-a.sandbox.toml"
if grep -qx "content_sha256 = \"$want_content\"" "$report" && grep -qx "evidence_sha256 = \"$want_evidence\"" "$report" \
    && [[ "$want_content" != "$want_evidence" ]]; then
    pass
else
    fail "the report does not hold the expected content and evidence hashes"
fi

# Case 18: a commit that changes only a fixture, after the reports were stamped, makes them stale.
# The importer's hash does not move (it skips fixtures), so only the evidence hash can catch this.
make_world fixturecommit
stamp_reports fixturecommit demo-a
stamp_reports fixturecommit demo-b
hash_before="$(expected_hash fixturecommit demo-b)"
printf 'def solve(values):\n    return 42\n' > "$tmp/fixturecommit/public/packs/demo-b/fixtures/python/known_correct.py"
git_in "$tmp/fixturecommit/public" add packs
git_in "$tmp/fixturecommit/public" commit -q -m "change only a fixture"
run_approve fixturecommit
if [[ "$(expected_hash fixturecommit demo-b)" == "$hash_before" && "$status" -eq 1 \
    && "$out" == *"REFUSED demo-b"* && "$out" == *"stale"* && "$out" == *"fixture"* && "$out" != *"REFUSED demo-a"* \
    && ! -e "$(private_record fixturecommit demo-a)" && ! -e "$(private_record fixturecommit demo-b)" ]]; then
    pass
else
    fail "fixture-only commit: status $status, out '$out'"
fi
# Stamping again on the new commit makes the batch approvable.
stamp_reports fixturecommit demo-b
run_approve fixturecommit
if [[ "$status" -eq 0 && -f "$(private_record fixturecommit demo-b)" ]]; then pass; else fail "re-stamp after a fixture change: status $status, out '$out'"; fi

# Case 19: a report written before evidence hashes existed (no evidence_sha256 line) is stale.
make_world oldreport
stamp_reports oldreport demo-a
stamp_reports oldreport demo-b
sed -i '/^evidence_sha256 = /d' "$tmp/oldreport/reports/demo-a.review.toml"
run_approve oldreport
if [[ "$status" -eq 1 && "$out" == *"REFUSED demo-a"* && "$out" == *"review report is stale"* ]]; then
    pass
else
    fail "report without an evidence hash: status $status, out '$out'"
fi

# Case 20: both refs are resolved to commit ids once, at the start. After that no git command
# names the ref again, so the version and both hashes come from the same commit.
make_world once
git_in "$tmp/once/public" branch review-branch
git_in "$tmp/once/private" branch review-branch
stamp_reports once demo-a
stamp_reports once demo-b
shim="$tmp/shim"
real_git="$(command -v git)"
real_python="$(command -v python3)"
mkdir -p "$shim"
printf '#!/bin/sh\nprintf "%%s\\n" "$*" >> "%s/git.log"\nexec "%s" "$@"\n' "$shim" "$real_git" > "$shim/git"
printf '#!/bin/sh\nprintf "%%s\\n" "$*" >> "%s/python.log"\nexec "%s" "$@"\n' "$shim" "$real_python" > "$shim/python3"
chmod +x "$shim/git" "$shim/python3"
: > "$shim/git.log"
: > "$shim/python.log"
PATH="$shim:$PATH" run_approve once --dry-run --public-ref review-branch --private-ref review-branch
ref_mentions="$(grep -c 'review-branch' "$shim/git.log" || true)"
sha_mentions="$(grep -c "$(git -C "$tmp/once/public" rev-parse HEAD)" "$shim/git.log" || true)"
if [[ "$status" -eq 0 && "$ref_mentions" -eq 2 && "$sha_mentions" -ge 4 ]]; then
    pass
else
    fail "refs resolved once: status $status, ref named by $ref_mentions git commands (wanted 2), sha used by $sha_mentions (wanted 4 or more)"
fi

# Case 21: each report file is opened by one process only, whatever number of fields it reads.
reads_bad=0
for kind in validator sandbox oracle review; do
    for slug in demo-a demo-b; do
        count="$(grep -c "$slug.$kind.toml" "$shim/python.log" || true)"
        [[ "$count" -eq 1 ]] || reads_bad=$((reads_bad + 1))
    done
done
if [[ "$reads_bad" -eq 0 ]]; then pass; else fail "$reads_bad report files were parsed more than once, or not at all"; fi

# Case 22: an ignored file under a pack path counts as uncommitted, in the stamp and in the approver.
# An ignored file outside the pack paths does not.
make_world ignored
printf '*.cache\n' > "$tmp/ignored/public/.gitignore"
printf '*.cache\n' > "$tmp/ignored/private/.gitignore"
git_in "$tmp/ignored/public" add .gitignore
git_in "$tmp/ignored/public" commit -q -m "ignore caches"
git_in "$tmp/ignored/private" add .gitignore
git_in "$tmp/ignored/private" commit -q -m "ignore caches"
printf 'x\n' > "$tmp/ignored/public/elsewhere.cache"
stamp_reports ignored demo-a
stamp_reports ignored demo-b
run_approve ignored --dry-run
if [[ "$status" -eq 0 ]]; then pass; else fail "an ignored file outside the packs refused the batch: status $status, out '$out'"; fi
printf 'x\n' > "$tmp/ignored/public/packs/demo-a/fixtures/python/leftover.cache"
printf 'x\n' > "$tmp/ignored/private/packs/demo-b/incorrect/leftover.cache"
run_approve ignored --dry-run
if [[ "$status" -eq 1 && "$out" == *"REFUSED demo-a"* && "$out" == *"REFUSED demo-b"* && "$out" == *"uncommitted"* ]]; then
    pass
else
    fail "ignored files under the pack paths: status $status, out '$out'"
fi
stamp_status=0
PACK_PUBLIC_ROOT="$tmp/ignored/public" PACK_PRIVATE_ROOT="$tmp/ignored/private" \
    "$stamp" stamp "$tmp/ignored/reports" demo-a validator pass "ok" > /dev/null 2>&1 || stamp_status=$?
if [[ "$stamp_status" -eq 3 ]]; then pass; else fail "stamp with an ignored file gave status $stamp_status, wanted 3"; fi
stamp_status=0
PACK_PUBLIC_ROOT="$tmp/ignored/public" PACK_PRIVATE_ROOT="$tmp/ignored/private" \
    "$stamp" stamp "$tmp/ignored/reports" demo-b validator pass "ok" > /dev/null 2>&1 || stamp_status=$?
if [[ "$stamp_status" -eq 3 ]]; then pass; else fail "stamp with an ignored private file gave status $stamp_status, wanted 3"; fi

printf 'pack-approve-batch tests: %s passed, %s failed\n' "$passed" "$failed"
[[ "$failed" -eq 0 ]]
