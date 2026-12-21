#!/usr/bin/env python3
"""Pack hashes over git blob bytes.

Content hash: mirrors catalogue-cli read_tree + judge build_manifest, but reads blobs via
`git show` so hashes match what an importer sees on a fresh checkout (eol=lf). It covers the
top-level files plus `reference/` and `incorrect/`, never `fixtures/` and never the approval
record. This is the hash an approval record names.

Evidence hash (`--evidence`): the same canonical form, but over EVERY committed file of the pack
in both trees (fixtures and dotfiles included), still without the approval record. A report names
it, so a report goes stale when any file of the pack changes, not only the files the importer reads.

Usage: pack-content-hash-git.py <pub-repo> <pub-ref> <pub-prefix> <prv-repo> <prv-ref> <prv-prefix> <slug> [--evidence]
Without the flag it prints the content hash. With it, two lines: the content hash, then the evidence hash.
Pass commit ids as refs so every read comes from the same commit.
"""
import hashlib
import subprocess
import sys

PACK_DIRS = ("reference", "incorrect")
APPROVAL = "approval.toml"


def blob(repo, ref, path):
    return subprocess.run(
        ["git", "-C", repo, "show", f"{ref}:{path}"],
        capture_output=True, check=True,
    ).stdout


def list_files(repo, ref, prefix):
    """Every committed file under `prefix`, as paths relative to it. Each is read once."""
    kind = subprocess.run(
        ["git", "-C", repo, "cat-file", "-t", f"{ref}:{prefix}"],
        capture_output=True, text=True,
    )
    if kind.returncode != 0 or kind.stdout.strip() != "tree":
        raise SystemExit(f"{prefix} is not a tree at {ref}")
    out = subprocess.run(
        ["git", "-C", repo, "ls-tree", "-r", "-z", "--name-only", ref, "--", prefix],
        capture_output=True, check=True,
    ).stdout
    files = {}
    for raw in out.split(b"\x00"):
        if not raw:
            continue
        try:
            path = raw.decode("utf-8")
        except UnicodeDecodeError:
            # The importer skips a name it cannot read; the evidence hash must not.
            files[raw.decode("utf-8", "surrogateescape")] = None
            continue
        rel = path[len(prefix):].lstrip("/")
        files[rel] = blob(repo, ref, path)
    return files


def importer_reads(rel):
    """True for a path the importer reads: a top-level file, or one directly in reference/ or incorrect/."""
    parts = rel.split("/")
    if parts[-1].startswith("."):
        return False
    return len(parts) == 1 or (len(parts) == 2 and parts[0] in PACK_DIRS)


def canon(entries):
    body = b"".join(f"{p}\0{entries[p]}\n".encode() for p in sorted(entries))
    return hashlib.sha256(body).hexdigest()


def main():
    args = sys.argv[1:]
    evidence = False
    if args and args[-1] == "--evidence":
        evidence = True
        args = args[:-1]
    pub_repo, pub_ref, pub_pre, prv_repo, prv_ref, prv_pre, slug = args[:7]
    content = {}
    everything = {}
    for prefix, repo, ref, pre in (
        ("public", pub_repo, pub_ref, f"{pub_pre}{slug}"),
        ("private", prv_repo, prv_ref, f"{prv_pre}{slug}"),
    ):
        for rel, data in list_files(repo, ref, pre).items():
            if rel == APPROVAL:
                continue
            if data is None:
                if evidence:
                    raise SystemExit(f"{prefix}/{slug}: a file name is not valid UTF-8")
                continue
            digest = hashlib.sha256(data).hexdigest()
            everything[f"{prefix}/{rel}"] = digest
            if importer_reads(rel):
                content[f"{prefix}/{rel}"] = digest
    print(canon(content))
    if evidence:
        print(canon(everything))


if __name__ == "__main__":
    main()
