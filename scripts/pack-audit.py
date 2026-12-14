"""Deterministic pack audit (public + private halves). Counts and pointers only.

Never prints hidden inputs, expected values, seeds or reference code. Reads the private
repo through `git show origin/main:<path>` (read-only; the checkout is `~/code/counterspell-packs-private`
and must have been fetched). It never executes pack code. Rewrites the machine fields of
`docs/catalogue-audit/tracker.toml` and `SUMMARY.md`; the manual review fields are preserved.

Usage: python3 scripts/pack-audit.py
"""
from __future__ import annotations

import ast
import json
import os
import re
import subprocess
import tomllib
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PACKS = ROOT / "packs"
PRIV = str(Path.home() / "code" / "counterspell-packs-private")
# Private ref to read. Defaults to origin/main. Set PACK_AUDIT_PRIVATE_REF to audit a branch, so that
# corrected packs are re-read from their new private half.
REF = os.environ.get("PACK_AUDIT_PRIVATE_REF", "origin/main")
JS_SAFE = 2**53 - 1

# STM-08 (Brighton, 7 Dec 2026 22:15): themed wording is flagged anywhere in the contract text
# (Task, Input, Output, Notes, Constraints), the scenario paragraph included. The `# Title` line is
# not scanned: a themed title or name is allowed, and the reviewer judges whether a kept word is
# explained in plain terms.
THEMED = ["marks?", "runes?", "boughs?", "arcs?", "folios?", "wards?", "rites?",
          "tall(?:y|ies)", "favou?rs?", "grilles?",
          "sigils?", "embers?", "lanterns?", "cauldrons?", "vaults?", "ledgers?", "spells?",
          "petitioners?", "treasur(?:e|es|y)", "scrolls?", "hex(?:es)?", "incantations?",
          "curses?", "relics?", "tombs?", "crypts?", "candles?", "wraiths?", "witch(?:es)?"]
THEMED_RE = re.compile(r"\b(" + "|".join(THEMED) + r")\b", re.I)

HEADINGS = ["Task", "Input", "Output", "Examples", "Constraints"]
HEADINGS_V2 = ["Task", "Input", "Output", "Notes", "Examples", "Constraints"]


def git_show(path: str) -> str | None:
    r = subprocess.run(["git", "-C", PRIV, "show", f"{REF}:{path}"],
                       capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else None


def private_files() -> dict[str, set[str]]:
    r = subprocess.run(["git", "-C", PRIV, "ls-tree", "-r", "--name-only", REF, "packs/"],
                       capture_output=True, text=True, check=True)
    out: dict[str, set[str]] = defaultdict(set)
    for line in r.stdout.splitlines():
        parts = line.split("/", 2)
        if len(parts) == 3:
            out[parts[1]].add(parts[2])
    return out


def sections(text: str) -> dict[str, str]:
    cur, buf, out = None, [], {}
    for line in text.splitlines():
        m = re.match(r"^## (.+?)\s*$", line)
        if m:
            if cur is not None:
                out[cur] = "\n".join(buf)
            cur, buf = m.group(1), []
        elif cur is not None:
            buf.append(line)
    if cur is not None:
        out[cur] = "\n".join(buf)
    return out


def heading_sequence(text: str) -> list[str]:
    """Every `## ` heading in order, duplicates kept (sections() keeps only the last body)."""
    return [m.group(1) for m in (re.match(r"^## (.+?)\s*$", line) for line in text.splitlines()) if m]


def expand_numbers(text: str) -> set[int]:
    text = re.sub(r"(\d+)\^(\d+)(\s*-\s*1)?",
                  lambda m: str(int(m.group(1)) ** int(m.group(2)) - (1 if m.group(3) else 0)), text)
    nums = set()
    for m in re.finditer(r"(?<![\w.])-?\d[\d_]*", text):
        try:
            nums.add(int(m.group(0).replace("_", "")))
        except ValueError:
            pass
    return nums


def schema_numbers(items) -> set[int]:
    nums: set[int] = set()
    for it in items:
        for k, v in it.items():
            if isinstance(v, int) and not isinstance(v, bool) and k != "type":
                nums.add(v)
    return nums


def tolist(v):
    if isinstance(v, tuple):
        return [tolist(x) for x in v]
    if isinstance(v, list):
        return [tolist(x) for x in v]
    return v


def conforms(value, item) -> str | None:
    """Return a reason string if `value` violates schema item, else None."""
    t = item["type"]
    if t == "int":
        if not isinstance(value, int) or isinstance(value, bool):
            return "not-int"
        if not item["min"] <= value <= item["max"]:
            return "int-out-of-range"
    elif t == "int_array":
        if not isinstance(value, list):
            return "not-list"
        if not item["min_len"] <= len(value) <= item["max_len"]:
            return "len-out-of-range"
        if any((not isinstance(x, int)) or isinstance(x, bool) or not item["min"] <= x <= item["max"] for x in value):
            return "element-out-of-range"
        if item.get("sorted") and value != sorted(value):
            return "not-sorted"
        if item.get("unique") and len(set(value)) != len(value):
            return "not-unique"
    elif t == "matrix":
        if not isinstance(value, list) or not all(isinstance(r, list) for r in value):
            return "not-matrix"
        if not item["min_rows"] <= len(value) <= item["max_rows"]:
            return "rows-out-of-range"
        for r in value:
            if not item["min_cols"] <= len(r) <= item["max_cols"]:
                return "cols-out-of-range"
            if any((not isinstance(x, int)) or isinstance(x, bool) or not item["min"] <= x <= item["max"] for x in r):
                return "element-out-of-range"
        if len({len(r) for r in value}) > 1:
            return "ragged"
    elif t == "string":
        if not isinstance(value, str):
            return "not-str"
        if not item["min_len"] <= len(value) <= item["max_len"]:
            return "len-out-of-range"
        if any(c not in item["alphabet"] for c in value):
            return "char-outside-alphabet"
    return None


def args_conform(args, items) -> str | None:
    if len(args) != len(items):
        return "arg-count"
    for a, it in zip(args, items):
        r = conforms(a, it)
        if r:
            return r
    return None


def allows_negative(items) -> bool:
    for it in items:
        if it["type"] in ("int", "int_array", "matrix") and it["min"] < 0:
            return True
    return False


def max_abs(items) -> int:
    m = 0
    for it in items:
        for k in ("min", "max"):
            if k in it:
                m = max(m, abs(it[k]))
    return m


def audit_pack(slug: str, priv: dict[str, set[str]], catalogue) -> dict:
    d = PACKS / slug
    f: list[dict] = []

    def flag(code: str, msg: str, sev: str = "triage"):
        f.append({"code": code, "sev": sev, "msg": msg})

    meta = tomllib.loads((d / "meta.toml").read_text(encoding="utf-8"))
    problem = (d / "problem.md").read_text(encoding="utf-8")
    hints = tomllib.loads((d / "hints.toml").read_text(encoding="utf-8"))
    items = meta["input_schema"]["items"]
    params = [p["name"] for p in meta["params"]]
    secs = sections(problem)
    rec: dict = {
        "slug": slug, "title": meta["title"], "difficulty": meta["difficulty"],
        "track": meta["track"], "concepts": meta["concepts"], "status": meta["status"],
        "pack_version": meta["pack_version"], "function": meta["function"],
        "params": [(p["name"], p["type"]) for p in meta["params"]], "returns": meta["returns"],
        "complexity_note": meta.get("complexity_note", ""),
        "sample_count": len(meta["samples"]),
        "schema_sizes": [it.get("max_len", it.get("max_rows", 0)) for it in items],
    }

    # ---- statement structure
    first = problem.splitlines()[0] if problem else ""
    if first != f"# {meta['title']}":
        flag("STM-TITLE", "first line is not the title", "defect")
    heads = heading_sequence(problem)
    if heads not in (HEADINGS, HEADINGS_V2):
        flag("STM-HEADINGS", f"headings are {heads}", "defect")
    if "\\`" in problem:
        flag("MD-ESCAPED-BACKTICK", "escaped backtick renders literally", "defect")
    if re.search(r"<[A-Za-z/]", problem):
        flag("MD-HTML", "raw HTML-like text", "defect")
    if len(problem) > 8000:
        flag("STM-LENGTH", "over 8000 characters", "defect")
    rec["statement_chars"] = len(problem)

    task = secs.get("Task", "")
    inp = secs.get("Input", "")
    out_s = secs.get("Output", "")
    ex = secs.get("Examples", "")
    con = secs.get("Constraints", "")
    notes = secs.get("Notes", "")

    # ---- signature in Task
    call = None
    for m in re.finditer(r"`(\w+)\(([^`]*)\)`", task):
        if m.group(1) == meta["function"]:
            call = [a.strip() for a in m.group(2).split(",") if a.strip()]
            break
    if call is None:
        flag("SIG-MISSING", "Task does not show the function call", "defect")
    elif call != params:
        flag("SIG-MISMATCH", f"Task shows {call}, params are {params}", "defect")

    # ---- params documented in Input
    for p in params:
        if f"`{p}`" not in inp:
            flag("INP-UNDEFINED-PARAM", f"`{p}` is not described in Input", "major")

    # ---- negatives vs "whole number"
    low = problem.lower()
    if allows_negative(items) and re.search(r"whole number", low):
        flag("TERM-WHOLE-NUMBER", "says 'whole number' but negatives are allowed", "major")
    if re.search(r"\bwhole numbers?\b", low) and not allows_negative(items):
        flag("TERM-WHOLE-NUMBER-OK", "uses 'whole number' (non-negative only)", "info")

    # ---- constraint numbers
    stmt_nums = {n for n in expand_numbers(inp + "\n" + con) if abs(n) >= 2}
    sch_nums = {n for n in schema_numbers(items) if abs(n) >= 2}
    only_stmt = sorted(stmt_nums - sch_nums)
    only_sch = sorted(sch_nums - stmt_nums)
    if only_stmt:
        flag("CON-STATEMENT-ONLY", f"numbers in statement not in schema: {only_stmt}")
    if only_sch:
        flag("CON-SCHEMA-ONLY", f"schema bounds not in statement: {only_sch}")

    # ---- JS safety
    big = [n for n in schema_numbers(items) if abs(n) > JS_SAFE]
    if big or any(abs(n) > JS_SAFE for n in stmt_nums):
        flag("JS-UNSAFE-RANGE", "a bound exceeds 2^53-1", "defect")
    mx = max_abs(items)
    if "bits" in meta["concepts"] and mx > 2**31 - 1:
        flag("JS-BITWISE-HAZARD", "bits concept with values above 2^31-1 (JS bitwise is 32-bit)", "major")

    # ---- examples vs samples
    samples = [(tolist(tuple(s["input"])), s["expected"]) for s in meta["samples"]]
    ex_lines = [l for l in ex.splitlines() if l.startswith("- ")]
    rec["example_count"] = len(ex_lines)
    unparsed = matched = unverified = wrong = nonconforming = 0
    for l in ex_lines:
        m = re.match(r"^- `(\w+)\((.*)\)`\s*(?:returns|gives)\s*`([^`]*)`", l)
        if not m:
            unparsed += 1
            continue
        try:
            args = tolist(ast.literal_eval(f"({m.group(2)},)"))
            exp = tolist(ast.literal_eval(m.group(3)))
        except Exception:  # noqa: BLE001
            unparsed += 1
            continue
        bad = args_conform(args, items)
        if bad:
            nonconforming += 1
            flag("EX-OUTSIDE-CONSTRAINTS", f"example violates schema ({bad})", "defect")
        hit = [s for s in samples if s[0] == args]
        if not hit:
            unverified += 1
        elif hit[0][1] != exp:
            wrong += 1
            flag("EX-WRONG", f"example result differs from sample expected: {l[:60]}", "defect")
        else:
            matched += 1
    if unparsed:
        flag("EX-UNPARSED", f"{unparsed} example line(s) not machine-readable")
    if unverified:
        flag("EX-UNVERIFIED", f"{unverified} statement example(s) are not authored samples (not covered by SBX-01)")
    sample_inputs_in_ex = matched
    if len(ex_lines) < 3:
        flag("EX-FEW", f"only {len(ex_lines)} example line(s)", "info")
    rec["examples"] = {"lines": len(ex_lines), "matched": matched, "unverified": unverified,
                       "unparsed": unparsed, "wrong": wrong}

    # ---- samples conform
    for i, s in enumerate(meta["samples"]):
        bad = args_conform(s["input"], items)
        if bad:
            flag("SMP-OUTSIDE", f"sample {i} violates schema ({bad})", "defect")

    # ---- theme density
    body = "\n".join([task, inp, out_s, notes, con])
    # Text in backticks is code: a function or parameter name is part of the signature and cannot be
    # renamed without breaking every earlier solution, so it is not scanned. Prose is.
    themed = [m.group(0).lower() for m in THEMED_RE.finditer(re.sub(r"`[^`\n]*`", " ", body))]
    rec["themed_terms"] = dict(Counter(themed))
    if themed:
        flag("LANG-THEMED-JARGON", f"themed terms in the contract text: {sorted(set(themed))}", "major" if len(themed) >= 3 else "triage")
    words = len(re.findall(r"\w+", body)) or 1
    rec["body_words"] = words
    if words < 55:
        flag("LANG-THIN", f"contract text is only {words} words", "triage")

    # ---- taxonomy
    for c in meta["concepts"]:
        if c not in catalogue["concepts"]:
            flag("TAX-UNKNOWN-CONCEPT", f"concept {c} not in catalogue.toml", "defect")
    if meta["track"] not in catalogue["tracks"]:
        flag("TAX-UNKNOWN-TRACK", f"track {meta['track']}", "defect")

    # ---- hints
    hl = hints.get("hint", [])
    if [h["rung"] for h in hl] != [1, 2, 3, 4]:
        flag("HNT-RUNGS", "rungs are not 1..4", "defect")
    for h in hl:
        fence = re.findall(r"```.*?```", h["text"], re.S)
        for fx in fence:
            if len(fx.strip().splitlines()) - 2 > 3:
                flag("HNT-FENCE", f"rung {h['rung']} code fence over 3 lines", "defect")
    rec["hint_chars"] = [len(h["text"]) for h in hl]

    # ---- private half (counts and pointers only)
    pf = priv.get(slug, set())
    rec["private"] = {
        "reference": "reference/solution.py" in pf,
        "incorrect": len([p for p in pf if p.startswith("incorrect/")]),
        "hidden": "hidden.toml" in pf, "generator": "generator.toml" in pf,
        "known_ghosts": "known_ghosts.toml" in pf,
    }
    if not rec["private"]["reference"]:
        flag("PRIV-NO-REFERENCE", "private reference missing", "defect")
    hidden_count = ghost_count = None
    ht = git_show(f"packs/{slug}/hidden.toml")
    if ht is not None:
        cases = tomllib.loads(ht).get("case", [])
        hidden_count = len(cases)
        seen = set()
        oob = dup = sample_overlap = badtype = missing_why = 0
        sample_ins = {json.dumps(s[0]) for s in samples}
        for i, c in enumerate(cases):
            args = tolist(c["input"])
            if args_conform(args, items):
                oob += 1
            key = json.dumps(args)
            if key in seen:
                dup += 1
            seen.add(key)
            if key in sample_ins:
                sample_overlap += 1
            exp = c["expected"]
            ok = (meta["returns"] == "int" and isinstance(exp, int) and not isinstance(exp, bool)) or \
                 (meta["returns"] == "str" and isinstance(exp, str)) or \
                 (meta["returns"] == "list[int]" and isinstance(exp, list))
            if not ok:
                badtype += 1
            if not str(c.get("why", "")).strip():
                missing_why += 1
        rec["hidden_checks"] = {"cases": hidden_count, "outside_schema": oob, "duplicate_inputs": dup,
                                "same_as_sample": sample_overlap, "wrong_expected_type": badtype}
        if oob:
            flag("HID-OUTSIDE-SCHEMA", f"{oob} hidden case(s) violate the schema", "defect")
        if badtype:
            flag("HID-EXPECTED-TYPE", f"{badtype} hidden case(s) expected-type mismatch", "defect")
        if dup:
            flag("HID-DUPLICATE", f"{dup} duplicate hidden input(s)", "major")
        if sample_overlap:
            flag("HID-EQUALS-SAMPLE", f"{sample_overlap} hidden case(s) equal a public sample input", "major")
        if hidden_count < 8:
            flag("HID-FEW", f"only {hidden_count} hidden cases", "major")
    else:
        flag("PRIV-NO-HIDDEN", "private hidden cases missing", "defect")
    gt = git_show(f"packs/{slug}/known_ghosts.toml")
    if gt is not None:
        ghosts = tomllib.loads(gt).get("ghost", [])
        ghost_count = len(ghosts)
        goob = sum(1 for g in ghosts if args_conform(tolist(g["input"]), items))
        rec["ghost_checks"] = {"ghosts": ghost_count, "outside_schema": goob}
        if goob:
            flag("GHO-OUTSIDE-SCHEMA", f"{goob} ghost input(s) violate the schema", "defect")
        if ghost_count < 2:
            flag("GHO-FEW", f"only {ghost_count} known ghost(s)", "major")
    else:
        flag("PRIV-NO-GHOSTS", "no known ghosts file", "major")
    rec["findings"] = f
    return rec


def fingerprint(rec, meta) -> str:
    return json.dumps([rec["params"], rec["returns"], meta["input_schema"]["items"]], sort_keys=True)


def main() -> None:
    cat = tomllib.loads((PACKS / "catalogue.toml").read_text(encoding="utf-8"))
    catalogue = {"tracks": {t["slug"] for t in cat["tracks"]},
                 "concepts": {c["slug"] for c in cat["concepts"]},
                 "concept_names": {c["slug"]: c["name"] for c in cat["concepts"]}}
    priv = private_files()
    slugs = sorted(p.name for p in PACKS.iterdir() if p.is_dir() and not p.name.startswith("_"))
    recs = []
    metas = {}
    for s in slugs:
        rec = audit_pack(s, priv, catalogue)
        recs.append(rec)
        metas[s] = tomllib.loads((PACKS / s / "meta.toml").read_text(encoding="utf-8"))

    # same-contract clusters (identical params, returns and schema bounds)
    clusters: dict[str, list[str]] = defaultdict(list)
    for r in recs:
        clusters[fingerprint(r, metas[r["slug"]])].append(r["slug"])
    same = [v for v in clusters.values() if len(v) > 1]
    for grp in same:
        for s in grp:
            next(r for r in recs if r["slug"] == s)["findings"].append(
                {"code": "DUP-SAME-CONTRACT", "sev": "triage",
                 "msg": f"identical signature and bounds as {[x for x in grp if x != s]}"})

    concept_use = Counter(c for r in recs for c in r["concepts"])
    write_outputs(recs, same, concept_use, catalogue)


REVIEW_STATES = ("unreviewed", "reviewed", "corrected", "verified", "blocked")
CHANGE_CLASSES = ("", "none", "editorial", "metadata", "behavioural")
MANUAL_DEFAULTS = {
    "review_status": "unreviewed",  # one of REVIEW_STATES
    "change_class": "",             # one of CHANGE_CLASSES
    "proposed_difficulty": "",
    "proposed_concepts": [],
    "defects_found": [],            # reviewer's own findings, sanitised (no hidden values)
    "corrections": [],              # what was changed
    "educational_value": "",        # one line: what skill this teaches
    "similar_to": [],               # slugs judged near-duplicates (after human review)
    "blocked_reason": "",
    "verification": "",             # evidence reference, e.g. sandbox report id
}


def toml_value(v) -> str:
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, str):
        return json.dumps(v, ensure_ascii=False)
    if isinstance(v, list):
        return "[" + ", ".join(toml_value(x) for x in v) + "]"
    raise TypeError(type(v))


def write_outputs(recs, same, concept_use, catalogue) -> None:
    out_dir = ROOT / "docs" / "catalogue-audit"
    out_dir.mkdir(parents=True, exist_ok=True)
    tracker = out_dir / "tracker.toml"
    previous: dict[str, dict] = {}
    if tracker.exists():
        for p in tomllib.loads(tracker.read_text(encoding="utf-8")).get("pack", []):
            previous[p["slug"]] = p
    # `reviews.toml` is the hand-written source for manual fields: one `[<slug>]` table per reviewed
    # pack. It wins over values carried in the previous tracker.
    reviews_file = out_dir / "reviews.toml"
    if reviews_file.exists():
        for slug, fields in tomllib.loads(reviews_file.read_text(encoding="utf-8")).items():
            unknown = set(fields) - set(MANUAL_DEFAULTS)
            if unknown:
                raise SystemExit(f"reviews.toml [{slug}] has unknown field(s): {sorted(unknown)}")
            if fields.get("review_status", "unreviewed") not in REVIEW_STATES:
                raise SystemExit(f"reviews.toml [{slug}] review_status is not one of {REVIEW_STATES}")
            if fields.get("change_class", "") not in CHANGE_CLASSES:
                raise SystemExit(f"reviews.toml [{slug}] change_class is not one of {CHANGE_CLASSES}")
            previous[slug] = {**previous.get(slug, {}), **fields}
    lines = [
        "# Catalogue audit tracker. Machine fields are rewritten by `scripts/pack-audit.py`;",
        "# the manual fields (review_status ... verification) are preserved across runs.",
        "# Counts and pointers only. No hidden inputs, expected values, seeds or reference code.",
        "",
    ]
    tally: Counter = Counter()
    for r in recs:
        old = previous.get(r["slug"], {})
        manual = {k: old.get(k, d) for k, d in MANUAL_DEFAULTS.items()}
        tally[manual["review_status"]] += 1
        sev = Counter(x["sev"] for x in r["findings"])
        priv = r["private"]
        hidden = r.get("hidden_checks", {})
        ghost = r.get("ghost_checks", {})
        lines.append("[[pack]]")
        machine = {
            "slug": r["slug"], "title": r["title"], "difficulty": r["difficulty"], "track": r["track"],
            "concepts": r["concepts"], "pack_version": r["pack_version"], "public_status": r["status"],
            "private_reference": priv["reference"], "private_incorrect_programs": priv["incorrect"],
            "hidden_cases": hidden.get("cases", 0), "known_ghosts": ghost.get("ghosts", 0),
            "statement_chars": r["statement_chars"], "contract_words": r["body_words"],
            "examples_in_statement": r["examples"]["lines"], "examples_unverified": r["examples"]["unverified"],
            "defects": sev.get("defect", 0), "major": sev.get("major", 0), "triage": sev.get("triage", 0),
            "finding_codes": sorted({x["code"] for x in r["findings"] if x["sev"] != "info"}),
            "findings": [f"{x['code']}: {x['msg']}" for x in r["findings"] if x["sev"] != "info"],
        }
        for k, v in {**machine, **manual}.items():
            lines.append(f"{k} = {toml_value(v)}")
        lines.append("")
    tracker.write_text("\n".join(lines), encoding="utf-8")

    sev_counts: Counter = Counter()
    code_counts: Counter = Counter()
    code_sev: dict[str, str] = {}
    for r in recs:
        for x in r["findings"]:
            sev_counts[x["sev"]] += 1
            code_counts[x["code"]] += 1
            code_sev[x["code"]] = x["sev"]
    md = ["# Catalogue audit summary", "",
          "Generated by `scripts/pack-audit.py`. Counts only; see `tracker.toml` for per-pack rows.", "",
          "## Progress", "",
          f"- Total packs: {len(recs)}",
          *[f"- {s}: {tally.get(s, 0)}" for s in REVIEW_STATES], "",
          "## Deterministic findings by code", "",
          "| Code | Severity | Packs |", "|---|---|---|"]
    for c, n in code_counts.most_common():
        md.append(f"| {c} | {code_sev[c]} | {n} |")
    md += ["", "## Same-contract clusters (triage; needs human judgement)", ""]
    for g in same:
        md.append("- " + ", ".join(g))
    md += ["", "## Concept usage", ""] + [f"- {c}: {n}" for c, n in concept_use.most_common()]
    (out_dir / "SUMMARY.md").write_text("\n".join(md) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
