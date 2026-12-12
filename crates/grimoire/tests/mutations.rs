//! One textual mutation per static diagnostic code (GRM-51).
//!
//! Each case copies the starter pack `packs/count-pairs` into a temporary
//! directory, applies one edit, and checks the exact list of error codes the
//! validator reports. The expected lists are written by hand. A companion code
//! appears only when the edit also breaks a later check, and the case says why.
//! Symlink cases need Unix, so this file is compiled only there.
//!
// test-change: GHO-6. The published count-pairs fixture changed, and the ghost
// mutations now synthesise private files instead of embedding hidden values.

#![cfg(unix)]

use counterspell_grimoire::codes;
use counterspell_grimoire::validate_static_with_retired;
use std::collections::BTreeSet;
use std::fs;
use std::path::{Path, PathBuf};

/// The starter pack every mutation starts from.
const BASE_PACK: &str = "../../packs/count-pairs";

/// The private pack-tree checkout: `COUNTERSPELL_PACKS_PRIVATE_ROOT`, or a
/// `counterspell-packs-private` checkout beside this repository. `reference/`,
/// `incorrect/` and `known_ghosts.toml` live there since the split.
fn private_pack_dir() -> Option<PathBuf> {
    std::env::var("COUNTERSPELL_PACKS_PRIVATE_ROOT")
        .ok()
        .map(PathBuf::from)
        .or_else(|| {
            let sibling =
                Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../counterspell-packs-private");
            sibling.is_dir().then_some(sibling)
        })
        .map(|root| root.join("packs/count-pairs"))
        .filter(|dir| dir.is_dir())
}

/// Codes with no textual trigger. GEN-02 guards the engine's own candidate stream, so
/// no pack text can reach it. The engine's property tests cover it instead.
const NOT_TEXT_REACHABLE: [&str; 2] = [
    "GEN-02",
    // LAY-07 (wrong-tree file) fires only on the public side of a pair or
    // public validation; this runner always sees an assembled tree. The
    // pair-side fixture in tests/layout.rs covers it instead (GRM-51).
    "LAY-07",
];

/// One change to the copied pack.
enum Edit {
    /// Replaces the first occurrence of `from` in `file` with `to`.
    Replace {
        file: &'static str,
        from: &'static str,
        to: String,
    },
    /// Deletes the whole line of `file` that starts with `key`, whatever value it holds.
    /// Cases use this so a published pack can change a number without breaking the case.
    RemoveLine {
        file: &'static str,
        key: &'static str,
    },
    /// Deletes everything from the first occurrence of `marker` to the end of `file`.
    /// Cases use this to drop a trailing table or block without quoting its content.
    RemoveFrom {
        file: &'static str,
        marker: &'static str,
    },
    /// Deletes a file from the pack.
    Remove { file: &'static str },
    /// Writes a whole file, creating its folder if needed.
    Write { file: &'static str, text: String },
    /// Hands the validator the text of the private repository's rotation file, which is
    /// where the shape rotation rule (SHP-06) looks. Without it that rule is skipped.
    RotationFile { text: &'static str },
    /// Makes `path` a symbolic link to `target`, both relative to the pack.
    Symlink {
        path: &'static str,
        target: &'static str,
    },
}

/// One mutation, the code it aims at, and the exact error codes the validator must report.
struct Case {
    code: &'static str,
    name: &'static str,
    edits: Vec<Edit>,
    expected: Vec<&'static str>,
}

fn replace(file: &'static str, from: &'static str, to: &str) -> Edit {
    Edit::Replace {
        file,
        from,
        to: to.to_owned(),
    }
}

/// Every mutation, one or more per static code. Each expected list is hand-written.
#[allow(
    clippy::too_many_lines,
    reason = "one flat table of cases is easier to review than many small functions"
)]
fn cases() -> Vec<Case> {
    vec![
        Case {
            code: "LAY-01",
            name: "required problem.md is missing",
            edits: vec![Edit::Remove {
                file: "problem.md",
            }],
            expected: vec!["LAY-01"],
        },
        Case {
            code: "LAY-02",
            name: "a file outside the allow-list",
            edits: vec![Edit::Write {
                file: "notes.txt",
                text: "scratch".to_owned(),
            }],
            expected: vec!["LAY-02"],
        },
        Case {
            code: "LAY-03",
            name: "a symbolic link inside the pack",
            edits: vec![Edit::Symlink {
                path: "incorrect/link.py",
                target: "reference/solution.py",
            }],
            expected: vec!["LAY-03"],
        },
        Case {
            code: "LAY-04",
            name: "reference larger than its 64 KB cap",
            edits: vec![Edit::Write {
                file: "reference/solution.py",
                text: format!(
                    "def count_pairs(values, target):\n{}",
                    "# padding line\n".repeat(5000)
                ),
            }],
            // A rejected file counts as missing, so the reference check also fires (REF-01).
            expected: vec!["LAY-04", "REF-01"],
        },
        Case {
            code: "LAY-05",
            name: "a NUL byte in problem.md",
            edits: vec![replace(
                "problem.md",
                "## Examples",
                "## Exa\u{0}mples",
            )],
            // A rejected file is skipped, so the statement checks do not run.
            expected: vec!["LAY-05"],
        },
        Case {
            code: "LAY-06",
            name: "slug differs from the directory name",
            edits: vec![replace("meta.toml", "slug = \"count-pairs\"", "slug = \"count-pair\"")],
            expected: vec!["LAY-06"],
        },
        Case {
            code: "MET-01",
            name: "meta.toml has a TOML syntax error",
            edits: vec![replace("meta.toml", "title = \"Count the Pairs\"", "title = \"Count the Pairs")],
            expected: vec!["MET-01"],
        },
        Case {
            code: "MET-02",
            name: "a required field is missing",
            edits: vec![Edit::RemoveLine {
                file: "meta.toml",
                key: "pack_version =",
            }],
            expected: vec!["MET-02"],
        },
        Case {
            code: "MET-03",
            name: "licence is not MIT",
            edits: vec![replace("meta.toml", "licence = \"MIT\"", "licence = \"GPL\"")],
            expected: vec!["MET-03"],
        },
        Case {
            code: "MET-04",
            name: "parameter type outside the launch set",
            edits: vec![replace(
                "meta.toml",
                "name = \"target\"\ntype = \"int\"",
                "name = \"target\"\ntype = \"float\"",
            )],
            expected: vec!["MET-04"],
        },
        Case {
            code: "MET-05",
            name: "parameter kind does not match the schema",
            edits: vec![replace("meta.toml", "name = \"target\"\ntype = \"int\"", "name = \"target\"\ntype = \"str\"")],
            expected: vec!["MET-05"],
        },
        Case {
            code: "MET-06",
            name: "schema with minimum above maximum",
            edits: vec![replace(
                "meta.toml",
                "min = -50, max = 50 }",
                "min = 50, max = -50 }",
            )],
            // The broken range no longer holds the samples or the ghost inputs. Each of the
            // three samples reports SMP-02, and each of the two ghosts reports KNG-02.
            expected: vec!["KNG-02", "KNG-02", "MET-06", "SMP-02", "SMP-02", "SMP-02"],
        },
        Case {
            code: "MET-07",
            name: "unordered comparator on an int return",
            edits: vec![replace("meta.toml", "comparator = \"exact\"", "comparator = \"unordered\"")],
            expected: vec!["MET-07"],
        },
        Case {
            code: "MET-08",
            name: "time limit above the launch cap",
            edits: vec![replace("meta.toml", "time_ms = 2000", "time_ms = 5000")],
            expected: vec!["MET-08"],
        },
        Case {
            code: "MET-09",
            name: "reference_complexity without a bench table",
            // [bench] is the last table of the published meta.toml.
            edits: vec![Edit::RemoveFrom {
                file: "meta.toml",
                marker: "\n[bench]\n",
            }],
            expected: vec!["MET-09"],
        },
        Case {
            code: "STM-01",
            name: "statement title differs from meta.toml",
            edits: vec![replace("problem.md", "# Count the Pairs\n", "# Count Pairs\n")],
            expected: vec!["STM-01"],
        },
        Case {
            code: "STM-02",
            name: "raw HTML in the statement",
            edits: vec![replace(
                "problem.md",
                "A position is never paired with itself.",
                "A position is never paired with itself. <b>Note</b>",
            )],
            expected: vec!["STM-02"],
        },
        Case {
            code: "SMP-01",
            name: "only one sample",
            edits: vec![
                replace(
                    "meta.toml",
                    "[[samples]]\ninput = [[5, 5], 10]\nexpected = 1\n",
                    "",
                ),
                replace(
                    "meta.toml",
                    "[[samples]]\ninput = [[-3, 3, 0], 0]\nexpected = 1\n",
                    "",
                ),
            ],
            expected: vec!["SMP-01"],
        },
        Case {
            code: "SMP-02",
            name: "sample expected value is a float, not an int",
            edits: vec![replace(
                "meta.toml",
                "input = [[5, 5], 10]\nexpected = 1\n",
                "input = [[5, 5], 10]\nexpected = 1.0\n",
            )],
            expected: vec!["SMP-02"],
        },
        Case {
            code: "SMP-03",
            name: "two samples with the same input",
            edits: vec![replace("meta.toml", "input = [[-3, 3, 0], 0]", "input = [[5, 5], 10]")],
            expected: vec!["SMP-03"],
        },
        Case {
            code: "GEN-01",
            name: "hidden count below 5",
            edits: vec![replace("generator.toml", "hidden_count = 12", "hidden_count = 4")],
            expected: vec!["GEN-01"],
        },
        Case {
            code: "SHP-01",
            name: "shape names a parameter that does not exist",
            edits: shaped_pack(
                "kind = \"rotated_sorted\"\nlist = 5\n",
                SHAPED_SAMPLES,
                SHAPED_HIDDEN,
                SHAPED_GHOST_INPUT,
                Some(SHAPED_ROTATION),
            ),
            expected: vec!["SHP-01"],
        },
        Case {
            code: "SHP-02",
            name: "shape names one parameter for two roles, so it cannot fit",
            edits: shaped_pack(
                "kind = \"rotated_sorted\"\nlist = 0\ntarget = 0\n",
                SHAPED_SAMPLES,
                SHAPED_HIDDEN,
                SHAPED_GHOST_INPUT,
                Some(SHAPED_ROTATION),
            ),
            expected: vec!["SHP-02"],
        },
        Case {
            code: "SHP-03",
            name: "a sample input repeats a value, so it is not a rotated sorted list",
            edits: shaped_pack(
                SHAPED_TABLE,
                "[[samples]]\ninput = [[3, 1, 2], 4]\nexpected = 0\n\n[[samples]]\ninput = [[9, 9], 10]\nexpected = 0\n",
                SHAPED_HIDDEN,
                SHAPED_GHOST_INPUT,
                Some(SHAPED_ROTATION),
            ),
            expected: vec!["SHP-03"],
        },
        Case {
            code: "SHP-04",
            name: "a curated hidden case repeats a value",
            edits: shaped_pack(
                SHAPED_TABLE,
                SHAPED_SAMPLES,
                "[[case]]\ninput = [[4, 4, 1], 5]\nexpected = 0\n",
                SHAPED_GHOST_INPUT,
                Some(SHAPED_ROTATION),
            ),
            expected: vec!["SHP-04"],
        },
        Case {
            code: "SHP-05",
            name: "a known-ghost input repeats a value",
            edits: shaped_pack(
                SHAPED_TABLE,
                SHAPED_SAMPLES,
                SHAPED_HIDDEN,
                "[[7, 7], 7]",
                Some(SHAPED_ROTATION),
            ),
            expected: vec!["SHP-05"],
        },
        Case {
            code: "SHP-06",
            name: "a shaped pack with no rotation record for its version",
            edits: shaped_pack(
                SHAPED_TABLE,
                SHAPED_SAMPLES,
                SHAPED_HIDDEN,
                SHAPED_GHOST_INPUT,
                Some(""),
            ),
            expected: vec!["SHP-06"],
        },
        Case {
            code: "HNT-01",
            name: "only three hints",
            // Rung 4 is the last hint of the published hints.toml.
            edits: vec![Edit::RemoveFrom {
                file: "hints.toml",
                marker: "\n[[hint]]\nrung = 4\n",
            }],
            expected: vec!["HNT-01"],
        },
        Case {
            code: "HNT-02",
            name: "a hint longer than 600 characters",
            edits: vec![replace(
                "hints.toml",
                // Puts 601 characters at the front of rung 1, whatever the hint says.
                "rung = 1\ntext = \"",
                &format!("rung = 1\ntext = \"{}", "a".repeat(601)),
            )],
            expected: vec!["HNT-02"],
        },
        Case {
            code: "KNG-01",
            name: "two known ghosts with the same id",
            edits: ghost_pack(
                "[[ghost]]\nid = \"same-ghost\"\nprogram = \"incorrect/mutation.py\"\nkind = \"wrong\"\ninput = [[1, 1], 2]\ngot = 1\nconcepts = [\"pairs\"]\nexplanation = \"A pair is counted once.\"\n\n[[ghost]]\nid = \"same-ghost\"\nprogram = \"incorrect/mutation.py\"\nkind = \"wrong\"\ninput = [[1, 1], 2]\ngot = 1\nconcepts = [\"pairs\"]\nexplanation = \"A pair is counted once.\"\n",
            ),
            expected: vec!["KNG-01"],
        },
        Case {
            code: "KNG-02",
            name: "known ghost input does not fit the schema",
            edits: ghost_pack(
                "[[ghost]]\nid = \"bad-input\"\nprogram = \"incorrect/mutation.py\"\nkind = \"wrong\"\ninput = [[0], 999]\ngot = 1\nconcepts = [\"pairs\"]\nexplanation = \"The target is outside the allowed range.\"\n",
            ),
            expected: vec!["KNG-02"],
        },
        Case {
            code: "KNG-03",
            name: "crash ghost that also has a got value",
            edits: ghost_pack(
                "[[ghost]]\nid = \"crash-with-got\"\nprogram = \"incorrect/mutation.py\"\nkind = \"crash\"\ninput = [[0], 0]\ngot = 1\nexception_class = \"ValueError\"\nconcepts = [\"pairs\"]\nexplanation = \"The program raises an error.\"\n",
            ),
            expected: vec!["KNG-03"],
        },
        Case {
            code: "KNG-04",
            name: "explanation claims minimality",
            edits: ghost_pack(
                "[[ghost]]\nid = \"minimal-claim\"\nprogram = \"incorrect/mutation.py\"\nkind = \"wrong\"\ninput = [[0], 0]\ngot = 1\nconcepts = [\"pairs\"]\nexplanation = \"The smallest input breaks it.\"\n",
            ),
            expected: vec!["KNG-04"],
        },
        Case {
            code: "KNG-05",
            name: "ghost concept not in the pack",
            edits: ghost_pack(
                "[[ghost]]\nid = \"wrong-concept\"\nprogram = \"incorrect/mutation.py\"\nkind = \"wrong\"\ninput = [[0], 0]\ngot = 1\nconcepts = [\"sorting\"]\nexplanation = \"The concept is not part of this pack.\"\n",
            ),
            expected: vec!["KNG-05"],
        },
        Case {
            code: "KNG-06",
            name: "dogfood flag in a catalogue pack",
            edits: ghost_pack(
                "[[ghost]]\nid = \"dogfood-ghost\"\nprogram = \"incorrect/mutation.py\"\nkind = \"wrong\"\ninput = [[0], 0]\ngot = 1\nconcepts = [\"pairs\"]\ndogfood = true\nexplanation = \"The flag is only for test packs.\"\n",
            ),
            expected: vec!["KNG-06"],
        },
        Case {
            code: "REF-01",
            name: "reference defines a different function",
            edits: vec![replace(
                "reference/solution.py",
                "def count_pairs(values, target):",
                "def count_pair(values, target):",
            )],
            expected: vec!["REF-01"],
        },
    ]
}

/// An invented shape table for the shaped fixtures: a rotated sorted `values` list.
const SHAPED_TABLE: &str = "kind = \"rotated_sorted\"\nlist = 0\n";

/// Two invented samples that follow `SHAPED_TABLE`.
const SHAPED_SAMPLES: &str = "[[samples]]\ninput = [[3, 1, 2], 4]\nexpected = 0\n\n[[samples]]\ninput = [[2, 9], 10]\nexpected = 0\n";

/// One invented curated case that follows `SHAPED_TABLE`.
const SHAPED_HIDDEN: &str = "[[case]]\ninput = [[4, 5, 1], 5]\nexpected = 0\n";

/// An invented known-ghost input that follows `SHAPED_TABLE`.
const SHAPED_GHOST_INPUT: &str = "[[7], 7]";

/// An invented rotation record for the shaped fixture's slug and version.
const SHAPED_ROTATION: &str =
    "[[rotated]]\nslug = \"count-pairs\"\npack_version = 1\nrotated_on = \"2026-12-11\"\n";

/// A shaped pack made only of invented files, laid over the copied starter pack. It
/// replaces `meta.toml`, `generator.toml`, `hidden.toml` and the known ghosts, so no
/// published or private value takes part. `problem.md` and the reference stay as copied;
/// the fixture keeps the starter slug, title, function and parameters. `rotation` is the
/// text of the rotation file handed to the validator (`None` leaves SHP-06 skipped).
fn shaped_pack(
    shape_table: &str,
    samples: &str,
    hidden: &str,
    ghost_input: &str,
    rotation: Option<&'static str>,
) -> Vec<Edit> {
    let meta = format!(
        "slug = \"count-pairs\"\ntitle = \"Count the Pairs\"\nstatus = \"draft\"\ndifficulty = \"easy\"\ntrack = \"arrays\"\nconcepts = [\"arrays\", \"pairs\", \"nested-loops\"]\norigin = \"original\"\nauthor = \"Brighton\"\nlicence = \"MIT\"\npack_version = 1\nfunction = \"count_pairs\"\nreturns = \"int\"\ncomparator = \"exact\"\n\n[[params]]\nname = \"values\"\ntype = \"list[int]\"\n\n[[params]]\nname = \"target\"\ntype = \"int\"\n\n[limits]\ntime_ms = 2000\nmem_mb = 256\n\n[input_schema]\ntype = \"tuple\"\nitems = [\n  {{ type = \"int_array\", min_len = 0, max_len = 30, min = -50, max = 50 }},\n  {{ type = \"int\", min = -100, max = 100 }},\n]\n\n{samples}"
    );
    let ghosts = format!(
        "[[ghost]]\nid = \"invented-ghost\"\nprogram = \"incorrect/mutation.py\"\nkind = \"wrong\"\ninput = {ghost_input}\ngot = 1\nconcepts = [\"pairs\"]\nexplanation = \"A pair is counted once.\"\n"
    );
    let mut edits = vec![
        Edit::Write {
            file: "meta.toml",
            text: meta,
        },
        Edit::Write {
            file: "generator.toml",
            text: format!("seed = 7\nhidden_count = 12\n\n[shape]\n{shape_table}"),
        },
        Edit::Write {
            file: "hidden.toml",
            text: hidden.to_owned(),
        },
    ];
    edits.extend(ghost_pack(&ghosts));
    if let Some(text) = rotation {
        edits.push(Edit::RotationFile { text });
    }
    edits
}

/// Writes a self-contained private ghost fixture without publishing a hidden input.
fn ghost_pack(known_ghosts: &str) -> Vec<Edit> {
    vec![
        Edit::Write {
            file: "known_ghosts.toml",
            text: known_ghosts.to_owned(),
        },
        Edit::Write {
            file: "incorrect/mutation.py",
            text: "def count_pairs(values, target):\n    return 0\n".to_owned(),
        },
    ]
}

/// A copy of the starter pack in a temporary directory, removed when the case ends.
struct Workspace(PathBuf);

impl Workspace {
    /// Copies the starter pack under a temporary root, keeping the directory name
    /// the slug needs. `reference/`, `incorrect/` and `known_ghosts.toml` are
    /// overlaid from the private checkout so the copy is a complete pack again.
    /// `None` means no private checkout — the case skips.
    fn copy_of_base(label: &str) -> Option<Self> {
        let private_dir = private_pack_dir()?;
        let root =
            std::env::temp_dir().join(format!("grimoire-mutation-{label}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&root);
        let pack = root.join("count-pairs");
        copy_dir(
            &Path::new(env!("CARGO_MANIFEST_DIR")).join(BASE_PACK),
            &pack,
        );
        for name in ["reference", "incorrect"] {
            copy_dir(&private_dir.join(name), &pack.join(name));
        }
        for name in ["known_ghosts.toml", "generator.toml", "hidden.toml"] {
            let source = private_dir.join(name);
            if source.is_file() {
                fs::copy(source, pack.join(name)).expect("copy private file");
            }
        }
        Some(Self(pack))
    }

    fn pack(&self) -> &Path {
        &self.0
    }
}

impl Drop for Workspace {
    fn drop(&mut self) {
        if let Some(root) = self.0.parent() {
            let _ = fs::remove_dir_all(root);
        }
    }
}

/// Copies a directory tree. Only the starter pack is copied, so no links are followed.
fn copy_dir(from: &Path, to: &Path) {
    fs::create_dir_all(to).expect("create copied directory");
    for entry in fs::read_dir(from).expect("read starter pack") {
        let entry = entry.expect("read directory entry");
        let target = to.join(entry.file_name());
        if entry.path().is_dir() {
            copy_dir(&entry.path(), &target);
        } else {
            fs::copy(entry.path(), target).expect("copy starter file");
        }
    }
}

/// Applies one edit to the copied pack.
fn apply(pack: &Path, edit: &Edit) {
    match edit {
        Edit::Replace { file, from, to } => {
            let path = pack.join(file);
            let text = fs::read_to_string(&path).expect("read file to edit");
            assert!(
                text.contains(from),
                "{file} does not contain the text to replace"
            );
            fs::write(path, text.replacen(from, to, 1)).expect("write edited file");
        }
        Edit::RemoveLine { file, key } => {
            let path = pack.join(file);
            let text = fs::read_to_string(&path).expect("read file to edit");
            let mut removed = 0;
            let kept: String = text
                .split_inclusive('\n')
                .filter(|line| {
                    let hit = line.starts_with(key);
                    removed += usize::from(hit);
                    !hit
                })
                .collect();
            assert_eq!(
                removed, 1,
                "{file} must have exactly one line starting with {key}"
            );
            fs::write(path, kept).expect("write edited file");
        }
        Edit::RemoveFrom { file, marker } => {
            let path = pack.join(file);
            let text = fs::read_to_string(&path).expect("read file to edit");
            let at = text
                .find(marker)
                .unwrap_or_else(|| panic!("{file} does not contain the marker to cut from"));
            fs::write(path, &text[..at]).expect("write edited file");
        }
        Edit::Remove { file } => fs::remove_file(pack.join(file)).expect("remove file"),
        Edit::Write { file, text } => {
            let path = pack.join(file);
            if let Some(parent) = path.parent() {
                fs::create_dir_all(parent).expect("create folder for file");
            }
            fs::write(path, text).expect("write file");
        }
        Edit::RotationFile { .. } => {}
        Edit::Symlink { path, target } => {
            let link = pack.join(path);
            if let Some(parent) = link.parent() {
                fs::create_dir_all(parent).expect("create folder for link");
            }
            std::os::unix::fs::symlink(pack.join(target), link).expect("create symlink");
        }
    }
}

/// Runs every edit of `case` on a fresh copy and returns the sorted error codes.
/// `None` means no private checkout is available; the case skips.
fn mutated_codes(index: usize, case: &Case) -> Option<Vec<&'static str>> {
    let workspace = Workspace::copy_of_base(&index.to_string())?;
    for edit in &case.edits {
        apply(workspace.pack(), edit);
    }
    let retired = case.edits.iter().find_map(|edit| match edit {
        Edit::RotationFile { text } => Some(*text),
        _ => None,
    });
    let report =
        validate_static_with_retired(workspace.pack(), retired).expect("mutated pack is readable");
    let mut found: Vec<&'static str> = report
        .diagnostics()
        .iter()
        .filter(|diagnostic| diagnostic.severity == counterspell_grimoire::report::Severity::Error)
        .map(|diagnostic| diagnostic.code)
        .collect();
    found.sort_unstable();
    Some(found)
}

#[test]
fn each_mutation_reports_exactly_its_expected_codes() {
    let mut mismatches = Vec::new();
    for (index, case) in cases().iter().enumerate() {
        let mut expected = case.expected.clone();
        expected.sort_unstable();
        assert!(
            expected.contains(&case.code),
            "{}: the expected list must name the target code {}",
            case.name,
            case.code
        );

        let Some(found) = mutated_codes(index, case) else {
            eprintln!("skipping mutations: no counterspell-packs-private checkout");
            return;
        };
        if found != expected {
            mismatches.push(format!(
                "{} ({}): expected {:?}, found {:?}",
                case.name, case.code, expected, found
            ));
        }
    }
    assert!(mismatches.is_empty(), "{}", mismatches.join("\n"));
}

#[test]
fn every_static_code_has_a_mutation_except_the_listed_exemption() {
    let targeted: BTreeSet<&str> = cases().iter().map(|case| case.code).collect();
    let required: BTreeSet<&str> = codes::ALL
        .iter()
        .map(|code| code.id)
        .filter(|id| {
            // SBX and BEN codes come from the sandbox stage, which runs after the static checks.
            !id.starts_with("SBX-") && !id.starts_with("BEN-") && !NOT_TEXT_REACHABLE.contains(id)
        })
        .collect();

    assert_eq!(targeted, required);
}
