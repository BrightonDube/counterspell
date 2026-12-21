//! The shape rules SHP-01 to SHP-06 on complete temporary packs (D13.6).
//!
//! Every pack here is invented. Inputs and the seed are throwaway values; no real
//! pack, hidden case or seed is read.

use counterspell_grimoire::{
    validate_static, validate_static_pair, validate_static_public, validate_static_with_retired,
};
use std::fs;
use std::path::{Path, PathBuf};

const PROBLEM: &str = "# Count the Pairs\n\n## Task\nCount pairs.\n\n## Input\nA list and a target.\n\n## Output\nA count.\n\n## Examples\nSee samples.\n\n## Constraints\nSmall.\n";

/// Two samples that are both rotated sorted lists.
const META: &str = r#"slug = "count-pairs"
title = "Count the Pairs"
status = "draft"
difficulty = "easy"
track = "arrays"
concepts = ["arrays", "pairs", "nested-loops"]
origin = "original"
author = "Brighton"
licence = "MIT"
pack_version = 2
function = "count_pairs"
returns = "int"
comparator = "exact"

[[params]]
name = "values"
type = "list[int]"

[[params]]
name = "target"
type = "int"

[limits]
time_ms = 2000
mem_mb = 256

[input_schema]
type = "tuple"
items = [
  { type = "int_array", min_len = 0, max_len = 30, min = -50, max = 50 },
  { type = "int", min = -100, max = 100 },
]

[[samples]]
input = [[3, 1, 2], 4]
expected = 0

[[samples]]
input = [[2, 9], 10]
expected = 0
"#;

const HINTS: &str = r#"[[hint]]
rung = 1
text = "Ask what a pair needs."

[[hint]]
rung = 2
text = "Loop over each first item."

[[hint]]
rung = 3
text = "Start the second loop after the first."

[[hint]]
rung = 4
text = "Change where the inner loop starts."
"#;

const GENERATOR: &str =
    "seed = 7\nhidden_count = 12\n\n[shape]\nkind = \"rotated_sorted\"\nlist = 0\n";

const REFERENCE: &str = "def count_pairs(values, target):\n    count = 0\n    for i in range(len(values)):\n        for j in range(i + 1, len(values)):\n            if values[i] + values[j] == target:\n                count += 1\n    return count\n";

const HIDDEN: &str = "[[case]]\ninput = [[4, 5, 1], 5]\nexpected = 0\n";

const GHOSTS: &str = "[[ghost]]\nid = \"same-element\"\nprogram = \"incorrect/mutation.py\"\nkind = \"wrong\"\ninput = [[7], 7]\ngot = 1\nconcepts = [\"pairs\"]\nexplanation = \"A pair is counted once.\"\n";

const INCORRECT: &str = "def count_pairs(values, target):\n    return 1\n";

/// The invented rotation record for the fixture pack at version 2.
const ROTATED: &str =
    "[[rotated]]\nslug = \"count-pairs\"\npack_version = 2\nrotated_on = \"2026-12-11\"\n";

/// A temporary directory removed when the test ends.
struct Temp(PathBuf);

impl Temp {
    fn new(label: &str) -> Self {
        let root =
            std::env::temp_dir().join(format!("grimoire-shape-{label}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&root);
        fs::create_dir_all(&root).expect("create temp root");
        Self(root)
    }
}

impl Drop for Temp {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn write(root: &Path, relative: &str, text: &str) {
    let path = root.join(relative);
    fs::create_dir_all(path.parent().expect("file has a folder")).expect("create folder");
    fs::write(path, text).expect("write fixture file");
}

/// An assembled pack (public and private files in one tree) under `temp/count-pairs`.
fn assembled(temp: &Temp) -> PathBuf {
    let pack = temp.0.join("count-pairs");
    write(&pack, "problem.md", PROBLEM);
    write(&pack, "meta.toml", META);
    write(&pack, "hints.toml", HINTS);
    write(&pack, "reference/solution.py", REFERENCE);
    write(&pack, "generator.toml", GENERATOR);
    write(&pack, "hidden.toml", HIDDEN);
    write(&pack, "known_ghosts.toml", GHOSTS);
    write(&pack, "incorrect/mutation.py", INCORRECT);
    pack
}

fn error_codes(report: &counterspell_grimoire::report::Report) -> Vec<&'static str> {
    let mut found: Vec<&'static str> = report
        .diagnostics()
        .iter()
        .filter(|d| d.severity == counterspell_grimoire::report::Severity::Error)
        .map(|d| d.code)
        .collect();
    found.sort_unstable();
    found
}

#[test]
fn a_clean_shaped_pack_with_its_rotation_record_has_no_errors() {
    let temp = Temp::new("clean");
    let pack = assembled(&temp);

    let report = validate_static_with_retired(&pack, Some(ROTATED)).expect("readable");

    assert_eq!(
        error_codes(&report),
        Vec::<&str>::new(),
        "{:?}",
        report.diagnostics()
    );
    assert!(report.checked().contains(&"shape".to_owned()));
    assert!(report.skipped().is_empty(), "{:?}", report.skipped());
}

#[test]
fn each_shape_fault_fires_exactly_its_code_with_the_right_pointer() {
    // (label, file, text to replace, replacement, expected code, expected pointer)
    let faults: [(&str, &str, &str, &str, &str, &str); 5] = [
        (
            "shp01",
            "generator.toml",
            "list = 0",
            "list = 5",
            "SHP-01",
            "/shape/list",
        ),
        (
            "shp02",
            "generator.toml",
            "list = 0\n",
            "list = 0\ntarget = 0\n",
            "SHP-02",
            "/shape",
        ),
        (
            "shp03",
            "meta.toml",
            "input = [[2, 9], 10]",
            "input = [[9, 9], 10]",
            "SHP-03",
            "/samples/1/input",
        ),
        (
            "shp04",
            "hidden.toml",
            "[[4, 5, 1], 5]",
            "[[4, 4, 1], 5]",
            "SHP-04",
            "/case/0/input",
        ),
        (
            "shp05",
            "known_ghosts.toml",
            "[[7], 7]",
            "[[7, 7], 7]",
            "SHP-05",
            "/ghost/0/input",
        ),
    ];
    for (label, file, from, to, code, pointer) in faults {
        let temp = Temp::new(label);
        let pack = assembled(&temp);
        let text = fs::read_to_string(pack.join(file)).expect("read file");
        assert!(text.contains(from), "{label}: fixture text changed");
        write(&pack, file, &text.replacen(from, to, 1));

        let report = validate_static_with_retired(&pack, Some(ROTATED)).expect("readable");

        assert_eq!(
            error_codes(&report),
            vec![code],
            "{label}: {:?}",
            report.diagnostics()
        );
        let found = report
            .diagnostics()
            .iter()
            .find(|d| d.code == code)
            .expect("the code is reported");
        assert_eq!(found.pointer.as_deref(), Some(pointer), "{label}");
    }
}

#[test]
fn an_unparseable_shape_table_is_shp_01_and_not_gen_01() {
    let temp = Temp::new("shp01-parse");
    let pack = assembled(&temp);
    write(
        &pack,
        "generator.toml",
        "seed = 7\nhidden_count = 12\n\n[shape]\nkind = \"hexagon\"\nlist = 0\n",
    );

    let report = validate_static_with_retired(&pack, Some(ROTATED)).expect("readable");

    assert_eq!(error_codes(&report), vec!["SHP-01"]);
    assert_eq!(
        report.diagnostics()[0].pointer.as_deref(),
        Some("/shape/kind")
    );
}

#[test]
fn a_shaped_pack_without_a_rotation_record_for_its_version_is_shp_06() {
    let temp = Temp::new("shp06");
    let pack = assembled(&temp);
    let other_version = ROTATED.replace("pack_version = 2", "pack_version = 1");

    for retired in ["", other_version.as_str()] {
        let report = validate_static_with_retired(&pack, Some(retired)).expect("readable");

        assert_eq!(
            error_codes(&report),
            vec!["SHP-06"],
            "retired file: {retired:?}"
        );
        assert_eq!(report.diagnostics()[0].pointer.as_deref(), Some("/shape"));
    }
}

#[test]
fn with_no_private_root_shp_06_is_skipped_and_the_report_says_so() {
    let temp = Temp::new("no-root");
    let pack = assembled(&temp);

    let report = validate_static(&pack).expect("readable");

    assert_eq!(
        error_codes(&report),
        Vec::<&str>::new(),
        "{:?}",
        report.diagnostics()
    );
    assert_eq!(report.skipped(), ["shape-rotation".to_owned()]);
}

#[test]
fn a_pair_run_reads_the_rotation_file_from_the_private_repository_root() {
    let temp = Temp::new("pair");
    let public = temp.0.join("public/count-pairs");
    write(&public, "problem.md", PROBLEM);
    write(&public, "meta.toml", META);
    write(&public, "hints.toml", HINTS);
    let repo = temp.0.join("private");
    let private = repo.join("packs/count-pairs");
    write(&private, "reference/solution.py", REFERENCE);
    write(&private, "generator.toml", GENERATOR);
    write(&private, "hidden.toml", HIDDEN);
    write(&private, "known_ghosts.toml", GHOSTS);
    write(&private, "incorrect/mutation.py", INCORRECT);

    // The repository has no rotation file yet: the shaped pack is refused.
    let missing = validate_static_pair(&public, &private).expect("readable");
    assert_eq!(
        error_codes(&missing),
        vec!["SHP-06"],
        "{:?}",
        missing.diagnostics()
    );

    // Once the record exists the same pack is clean, with nothing skipped.
    write(&repo, "retired-values.toml", ROTATED);
    let recorded = validate_static_pair(&public, &private).expect("readable");
    assert_eq!(
        error_codes(&recorded),
        Vec::<&str>::new(),
        "{:?}",
        recorded.diagnostics()
    );
    assert!(recorded.skipped().is_empty(), "{:?}", recorded.skipped());
}

#[test]
fn public_only_mode_skips_the_shape_rules_and_says_so() {
    let temp = Temp::new("public");
    let public = temp.0.join("count-pairs");
    write(&public, "problem.md", PROBLEM);
    write(&public, "meta.toml", META);
    write(&public, "hints.toml", HINTS);

    let report = validate_static_public(&public).expect("readable");

    assert!(
        report.skipped().contains(&"shape".to_owned()),
        "{:?}",
        report.skipped()
    );
    assert!(!report.checked().contains(&"shape".to_owned()));
    assert!(error_codes(&report)
        .iter()
        .all(|code| !code.starts_with("SHP-")));
}

#[test]
fn a_pack_without_a_shape_is_unchanged_by_the_shape_rules() {
    let temp = Temp::new("unshaped");
    let pack = assembled(&temp);
    write(&pack, "generator.toml", "seed = 7\nhidden_count = 12\n");

    let report = validate_static_with_retired(&pack, Some("")).expect("readable");

    // The fixture's hidden case and ghost are not required to follow any shape.
    assert_eq!(
        error_codes(&report),
        Vec::<&str>::new(),
        "{:?}",
        report.diagnostics()
    );
    assert!(!report.checked().contains(&"shape".to_owned()));
}

// ---- the batch path: `validate --private-root` supplies the rotation records ----

fn validate_cli(pack: &Path, private_root: Option<&Path>) -> std::process::Output {
    let mut command = std::process::Command::new(env!("CARGO_BIN_EXE_validate"));
    command.arg("validate").arg(pack);
    if let Some(root) = private_root {
        command.arg("--private-root").arg(root);
    }
    command.output().expect("the validate command runs")
}

#[test]
fn the_cli_with_a_private_root_requires_the_rotation_record() {
    let temp = Temp::new("cli-missing");
    let pack = assembled(&temp);
    let private_root = temp.0.join("private");
    write(&private_root, "retired-values.toml", "");

    let output = validate_cli(&pack, Some(&private_root));

    assert_eq!(output.status.code(), Some(1));
    assert!(String::from_utf8_lossy(&output.stdout).contains("SHP-06"));
}

#[test]
fn the_cli_with_a_private_root_passes_when_the_record_exists() {
    let temp = Temp::new("cli-recorded");
    let pack = assembled(&temp);
    let private_root = temp.0.join("private");
    write(&private_root, "retired-values.toml", ROTATED);

    let output = validate_cli(&pack, Some(&private_root));

    assert_eq!(
        output.status.code(),
        Some(0),
        "{}",
        String::from_utf8_lossy(&output.stdout)
    );
}

#[test]
fn the_cli_fails_loudly_when_the_rotation_file_cannot_be_read_as_toml() {
    let temp = Temp::new("cli-broken");
    let pack = assembled(&temp);
    let private_root = temp.0.join("private");
    write(&private_root, "retired-values.toml", "[[rotated]\n");

    let output = validate_cli(&pack, Some(&private_root));

    assert_eq!(output.status.code(), Some(2));
    assert!(String::from_utf8_lossy(&output.stderr).contains("retired-values.toml"));
}
