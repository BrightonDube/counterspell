#!/usr/bin/env python3
"""Cheap all-packs check: does a hint quote a sample output or a hidden case?

catalogue-quality-overhaul (Brighton, 8 Dec 2026). For every pack it flags a hint rung that holds:

  sample-expected   a sample's expected output, as a token. This uses the SAME matching rule as the
                    pipeline's S7 check `HNT-03` (crates/grimoire/src/pipeline/hint_leak.rs,
                    `contains_token`): compare ignoring letter case; a plain word or number must be a
                    whole token (no letter or digit directly before or after it); a value with
                    punctuation, such as a list, also matches when spaces are removed from both sides.
  sample-expected-small
                    the same match, but the sample's expected value is trivial (see below). HNT-03 is
                    strict on purpose, and a value such as 0, 1 or -1 is also a loop start, a return
                    code or a formula constant, so most of these hits are ordinary rules, not a leak.
                    They are kept apart so that `sample-expected` stays a list worth fixing; a reviewer
                    reads the small ones.
  hidden-input      the full input of a curated hidden case: every argument appears (by the same rule)
                    and the whole input is not trivial (at least 6 characters as compact JSON).
  hidden-expected   the expected value of a curated hidden case, when it is not trivial.

Trivial means a boolean, null, an integer between -9 and 9, a string shorter than 3 characters, or a
list or object of fewer than 4 characters as compact JSON (`[]`, `[0]`).

The hidden checks read the private tree (hidden.toml). Without a private tree only the sample check
runs, and the summary says so.

Output is slug, rung and kind ONLY. The matched value is never printed. A value that is read from
the private tree stays in memory.

Usage:
  scripts/pack-hint-leak-check.py [--packs DIR] [--private-root DIR] [--slugs a,b,c]

Defaults: --packs packs (next to this script's repository), --private-root
$COUNTERSPELL_PACKS_PRIVATE_ROOT. Packs whose directory name starts with `_` are skipped.

Exit codes: 0 no hit, 1 at least one hit, 2 usage or an unreadable file.
"""
import argparse
import json
import os
import sys
import tomllib
from collections import Counter

KINDS = ("sample-expected", "sample-expected-small", "hidden-input", "hidden-expected")
MIN_INPUT_LENGTH = 6


def without_spaces(text):
    return "".join(ch for ch in text if not ch.isspace())


def has_whole_token(text, value):
    """True when `value` appears in `text` with no letter or digit directly before or after it.

    Matches do not overlap, like Rust's `match_indices`.
    """
    start = 0
    while True:
        found = text.find(value, start)
        if found < 0:
            return False
        end = found + len(value)
        before_is_word = found > 0 and text[found - 1].isalnum()
        after_is_word = end < len(text) and text[end].isalnum()
        if not before_is_word and not after_is_word:
            return True
        start = end


def blank_first_token(text, value):
    """Like `contains_token`, but returns `text` with the first match replaced by spaces (or None).

    Used for a multi-argument hidden input, so that each argument needs its own match and a value
    inside one argument never counts as a second argument.
    """
    if not value.strip():
        return None
    low = text.lower()
    val = value.lower()
    start = 0
    while True:
        found = low.find(val, start)
        if found < 0:
            break
        end = found + len(val)
        before_is_word = found > 0 and low[found - 1].isalnum()
        after_is_word = end < len(low) and low[end].isalnum()
        if not before_is_word and not after_is_word:
            return text[:found] + " " * len(val) + text[end:]
        start = end
    if any(not ch.isalnum() and not ch.isspace() for ch in val):
        squeezed = without_spaces(val)
        positions = [i for i, ch in enumerate(low) if not ch.isspace()]
        packed = "".join(low[i] for i in positions)
        found = packed.find(squeezed)
        if found >= 0:
            first, last = positions[found], positions[found + len(squeezed) - 1]
            # Blank the whole word the match sits in, so the rest of it (the `3` of `-23` after
            # matching `-2`) cannot count as another argument.
            while first > 0 and low[first - 1].isalnum() and low[first].isalnum():
                first -= 1
            while last + 1 < len(low) and low[last + 1].isalnum() and low[last].isalnum():
                last += 1
            return text[:first] + " " * (last + 1 - first) + text[last + 1:]
    return None


def contains_token(text, value):
    """The HNT-03 matching rule, mirrored from `contains_token` in hint_leak.rs."""
    if not value.strip():
        return False
    text = text.lower()
    value = value.lower()
    if has_whole_token(text, value):
        return True
    if any(not ch.isalnum() and not ch.isspace() for ch in value):
        return without_spaces(value) in without_spaces(text)
    return False


def value_text(value):
    """How a stored value is written in a hint: a string as itself, anything else as JSON."""
    if isinstance(value, str):
        return value
    return json.dumps(value, ensure_ascii=False)


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def expected_is_trivial(value):
    if value is None or isinstance(value, bool):
        return True
    if isinstance(value, int):
        return -9 <= value <= 9
    if isinstance(value, float):
        return len(compact(value)) < 3
    if isinstance(value, str):
        return len(value) < 3
    return len(compact(value)) < 4


def full_input_text_appears(rung_text, case_input):
    """True when the whole input of a hidden case appears in the rung (see the module note)."""
    if len(compact(case_input)) < MIN_INPUT_LENGTH:
        return False
    if not isinstance(case_input, list) or not case_input:
        return contains_token(rung_text, value_text(case_input))
    remaining = rung_text
    # Longest argument first, so a short value cannot use up text that a longer one needs.
    for arg in sorted(case_input, key=lambda a: len(value_text(a)), reverse=True):
        remaining = blank_first_token(remaining, value_text(arg))
        if remaining is None:
            return False
    return True


class PackReadError(Exception):
    """A pack file is missing, unreadable or has the wrong shape. The message never holds file content."""


def load_toml(path):
    with open(path, "rb") as handle:
        data = handle.read()
    return tomllib.loads(data.decode("utf-8"))


def rungs_of(hints):
    """(rung number, text) pairs. A rung without a number takes its position."""
    result = []
    entries = hints.get("hint", [])
    if not isinstance(entries, list):
        raise PackReadError("hints.toml: `hint` is not a list of tables")
    for position, hint in enumerate(entries, start=1):
        if not isinstance(hint, dict):
            raise PackReadError("hints.toml: a `hint` entry is not a table")
        rung = hint.get("rung", position)
        text = hint.get("text", "")
        if isinstance(text, str):
            result.append((rung if isinstance(rung, int) else position, text))
    return result


def check_pack(slug, public_dir, private_dir, require_files=False):
    """Returns (hits, had_private, checked). A hit is (rung, kind).

    A pack without both hints.toml and meta.toml is not checked. When the pack was named with
    --slugs (`require_files`), that is an error instead.
    """
    hints_path = os.path.join(public_dir, "hints.toml")
    meta_path = os.path.join(public_dir, "meta.toml")
    if not os.path.isfile(hints_path) or not os.path.isfile(meta_path):
        if require_files:
            raise PackReadError("hints.toml or meta.toml is missing")
        return [], False, False
    rungs = rungs_of(load_toml(hints_path))
    meta = load_toml(meta_path)
    sample_values = [
        (value_text(sample["expected"]), expected_is_trivial(sample["expected"]))
        for sample in meta.get("samples", [])
        if "expected" in sample
    ]
    hidden_cases = []
    had_private = False
    hidden_path = os.path.join(private_dir, "hidden.toml") if private_dir else ""
    if hidden_path and os.path.isfile(hidden_path):
        had_private = True
        hidden_cases = load_toml(hidden_path).get("case", [])

    hits = set()
    for rung, text in rungs:
        for value, small in sample_values:
            if contains_token(text, value):
                hits.add((rung, "sample-expected-small" if small else "sample-expected"))
        for case in hidden_cases:
            if "input" in case and full_input_text_appears(text, case["input"]):
                hits.add((rung, "hidden-input"))
            if "expected" in case and not expected_is_trivial(case["expected"]):
                if contains_token(text, value_text(case["expected"])):
                    hits.add((rung, "hidden-expected"))
    return sorted(hits), had_private, True


def main(argv):
    root = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    parser = argparse.ArgumentParser(description="Flag hints that quote a sample output or a hidden case.")
    parser.add_argument("--packs", default=os.path.join(root, "packs"))
    parser.add_argument("--private-root", default=os.environ.get("COUNTERSPELL_PACKS_PRIVATE_ROOT", ""))
    parser.add_argument("--slugs", default=None)
    try:
        args = parser.parse_args(argv)
    except SystemExit as error:
        return 2 if error.code else 0
    packs_dir = args.packs
    if not os.path.isdir(packs_dir):
        print("pack-hint-leak-check: the packs folder is missing", file=sys.stderr)
        return 2
    private_packs = os.path.join(args.private_root, "packs") if args.private_root else ""
    wanted = None
    if args.slugs is not None:
        wanted = [s.strip() for s in args.slugs.split(",") if s.strip()]
        if not wanted:
            print("pack-hint-leak-check: --slugs names no pack", file=sys.stderr)
            return 2
    slugs = sorted(
        name
        for name in os.listdir(packs_dir)
        if os.path.isdir(os.path.join(packs_dir, name)) and not name.startswith("_")
    )
    if wanted is not None:
        unknown = [s for s in wanted if s not in slugs]
        if unknown:
            print("pack-hint-leak-check: a named slug has no pack folder", file=sys.stderr)
            return 2
        slugs = [s for s in slugs if s in wanted]

    counts = Counter()
    packs_with_hits = 0
    without_private = 0
    checked = 0
    for slug in slugs:
        private_dir = os.path.join(private_packs, slug) if private_packs else ""
        try:
            hits, had_private, was_checked = check_pack(
                slug, os.path.join(packs_dir, slug), private_dir, require_files=wanted is not None
            )
        except (OSError, UnicodeDecodeError, tomllib.TOMLDecodeError, KeyError, TypeError, AttributeError, PackReadError):
            print(f"pack-hint-leak-check: could not read {slug}", file=sys.stderr)
            return 2
        if not was_checked:
            continue
        checked += 1
        if not had_private:
            without_private += 1
        for rung, kind in hits:
            print(f"{slug} rung {rung} {kind}")
            counts[kind] += 1
        if hits:
            packs_with_hits += 1
    total = sum(counts.values())
    print(
        f"checked {checked} packs; {total} hits in {packs_with_hits} packs; "
        + ", ".join(f"{kind} {counts[kind]}" for kind in KINDS)
    )
    if without_private:
        print(f"{without_private} packs had no private hidden.toml, so only the sample check ran for them")
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
