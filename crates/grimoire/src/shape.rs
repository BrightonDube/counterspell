//! Valid-shape rules `SHP-01` to `SHP-06` (design D13.6).
//!
//! A pack opts in with a `[shape]` table in its private `generator.toml`. These
//! checks read the declaration and the pack's own files. They never run code, and
//! no message shows an input value.

use crate::codes;
use crate::hidden;
use crate::meta::{Generator, Meta};
use crate::pack::Pack;
use crate::report::{Diagnostic, Report};
use counterspell_engine::Shape;
use serde::Deserialize;
use serde_json::Value;

/// The private file that holds the generator settings and the shape.
const GENERATOR_FILE: &str = "generator.toml";

/// Parses the private `generator.toml`.
///
/// A file that parses is returned as it is. When it does not, the shape table is
/// parsed apart from the rest: a shape that fails reports `SHP-01` and the
/// settings still load (without the shape); anything else reports `GEN-01`.
pub(crate) fn parse_generator(text: &str, report: &mut Report) -> Option<Generator> {
    if let Ok(generator) = toml::from_str::<Generator>(text) {
        return Some(generator);
    }
    let gen_01 = |report: &mut Report| {
        report.push(Diagnostic::new(
            codes::GEN_01,
            GENERATOR_FILE,
            None,
            "generator.toml does not parse",
        ));
    };
    let Ok(mut table) = text.parse::<toml::Table>() else {
        gen_01(report);
        return None;
    };
    let Some(shape_value) = table.remove("shape") else {
        gen_01(report);
        return None;
    };
    let Ok(generator) = toml::Value::Table(table).try_into::<Generator>() else {
        gen_01(report);
        return None;
    };
    let pointer = match shape_value.try_into::<Shape>() {
        Ok(_) => "/shape".to_owned(),
        Err(error) => shape_pointer(error.message()),
    };
    report.push(Diagnostic::new(
        codes::SHP_01,
        GENERATOR_FILE,
        Some(&pointer),
        "the [shape] table does not parse: check the kind and the field names",
    ));
    Some(generator)
}

/// The JSON Pointer of the shape field a parser message names, or `/shape`.
fn shape_pointer(message: &str) -> String {
    let named = |marker: &str| {
        let rest = message.split_once(marker)?.1;
        Some(rest.split('`').next()?.to_owned())
    };
    if message.contains("variant `") {
        return "/shape/kind".to_owned();
    }
    named("field `")
        .filter(|field| !field.is_empty())
        .map_or_else(|| "/shape".to_owned(), |field| format!("/shape/{field}"))
}

/// Checks the declared shape against the schema and against the pack's own inputs.
///
/// Does nothing when the pack has no shape. `retired_values` is the text of the
/// private repository's `retired-values.toml`; `None` means the check has no
/// private root, so `SHP-06` is skipped and the report says so.
pub(crate) fn check(meta: &Meta, pack: &Pack, retired_values: Option<&str>, report: &mut Report) {
    let Some(shape) = meta
        .generator
        .as_ref()
        .and_then(|generator| generator.shape.as_ref())
    else {
        return;
    };
    report.mark_checked("shape");
    // A broken base schema is MET-06's to report. The shape cannot be judged against it.
    if meta.input_schema.check_definition().is_ok() {
        match shape.check_definition(&meta.input_schema) {
            Ok(()) => check_inputs(shape, meta, pack, report),
            Err(error) => {
                let (code, pointer) = if error.is_shape_reference() {
                    (codes::SHP_01, reference_pointer(shape, &error.to_string()))
                } else {
                    (codes::SHP_02, "/shape".to_owned())
                };
                report.push(Diagnostic::new(
                    code,
                    GENERATOR_FILE,
                    Some(&pointer),
                    format!("the shape does not fit the schema: {error}"),
                ));
            }
        }
    }
    check_rotation(meta, retired_values, report);
}

/// The pointer of the declaration field that holds the parameter number an error names.
fn reference_pointer(shape: &Shape, message: &str) -> String {
    let number = message
        .split_once("shape parameter ")
        .map(|(_, rest)| {
            rest.chars()
                .take_while(char::is_ascii_digit)
                .collect::<String>()
        })
        .and_then(|digits| digits.parse::<u64>().ok());
    let found = number.and_then(|number| {
        let Ok(Value::Object(fields)) = serde_json::to_value(shape) else {
            return None;
        };
        fields
            .iter()
            .find(|(_, value)| {
                value.as_u64() == Some(number)
                    || value
                        .as_array()
                        .is_some_and(|list| list.iter().any(|item| item.as_u64() == Some(number)))
            })
            .map(|(key, _)| key.clone())
    });
    found.map_or_else(|| "/shape".to_owned(), |key| format!("/shape/{key}"))
}

/// `SHP-03`, `SHP-04` and `SHP-05`: every authored input follows the shape.
fn check_inputs(shape: &Shape, meta: &Meta, pack: &Pack, report: &mut Report) {
    // Every authored input is checked against the shape, even one the plain schema also
    // refuses (a range or length break is a separate fact). Only an input whose JSON types
    // are wrong is left to its own code (SMP-02, KNG-02), because the shape cannot read it.
    let breaks_shape =
        |input: &Value| shape_can_read(&meta.input_schema, input) && shape.accepts(input).is_err();
    for (index, sample) in meta.samples.iter().enumerate() {
        if let Err(reason) = shape.accepts(&sample.input) {
            if shape_can_read(&meta.input_schema, &sample.input) {
                report.push(Diagnostic::new(
                    codes::SHP_03,
                    "meta.toml",
                    Some(&format!("/samples/{index}/input")),
                    format!("sample {index} does not follow the shape: {reason}"),
                ));
            }
        }
    }
    if let Some(Ok(cases)) = pack.text(hidden::HIDDEN_FILE).map(hidden::curated_cases) {
        for (index, (input, _)) in cases.iter().enumerate() {
            if breaks_shape(input) {
                report.push(Diagnostic::new(
                    codes::SHP_04,
                    hidden::HIDDEN_FILE,
                    Some(&format!("/case/{index}/input")),
                    format!("curated hidden case {index} does not follow the shape"),
                ));
            }
        }
    }
    let ghosts = pack
        .text("known_ghosts.toml")
        .and_then(|text| toml::from_str::<GhostInputs>(text).ok());
    for (index, ghost) in ghosts.iter().flat_map(|file| &file.ghost).enumerate() {
        if breaks_shape(&ghost.input) {
            report.push(Diagnostic::new(
                codes::SHP_05,
                "known_ghosts.toml",
                Some(&format!("/ghost/{index}/input")),
                format!("known ghost {index} does not follow the shape"),
            ));
        }
    }
}

/// Whether the shape can read `input`: the plain schema accepts it, or refuses it only for a
/// range, length or ordering reason. A wrong JSON type or tuple arity cannot be read.
fn shape_can_read(schema: &counterspell_engine::Schema, input: &Value) -> bool {
    schema.contains(input).map_or_else(
        |violation| {
            !(violation.reason.starts_with("expected ")
                || violation.reason == "tuple has the wrong arity")
        },
        |()| true,
    )
}

/// `SHP-06`: a shaped pack needs a rotation record for its slug and version.
fn check_rotation(meta: &Meta, retired_values: Option<&str>, report: &mut Report) {
    let records = retired_values.and_then(|text| toml::from_str::<RotationRecords>(text).ok());
    let Some(records) = records else {
        // No private root, or a retired file that does not parse (the importer reports
        // that on its own). Either way the rule was not checked, and the report says so.
        report.mark_skipped("shape-rotation");
        return;
    };
    let recorded = records
        .rotated
        .iter()
        .any(|record| record.slug == meta.slug && record.pack_version == meta.pack_version);
    if !recorded {
        report.push(Diagnostic::new(
            codes::SHP_06,
            GENERATOR_FILE,
            Some("/shape"),
            "the pack has a shape but retired-values.toml has no [[rotated]] record for this slug and pack_version",
        ));
    }
}

/// Only the `input` of each `[[ghost]]`. The other fields belong to the ghost checks.
#[derive(Deserialize)]
struct GhostInputs {
    #[serde(default)]
    ghost: Vec<GhostInput>,
}

#[derive(Deserialize)]
struct GhostInput {
    input: Value,
}

/// Only the `[[rotated]]` records of `retired-values.toml`.
#[derive(Deserialize)]
struct RotationRecords {
    #[serde(default)]
    rotated: Vec<Rotation>,
}

#[derive(Deserialize)]
struct Rotation {
    slug: String,
    pack_version: i64,
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fixtures;

    const SHAPE: &str = "\n[shape]\nkind = \"rotated_sorted\"\nlist = 0\n";

    /// The fixture `meta.toml` with two samples that are rotated sorted lists.
    fn shaped_meta_text() -> String {
        fixtures::valid_text()
            .replace("input = [[1, 2, 3, 2], 4]", "input = [[3, 1, 2], 4]")
            .replace("input = [[5, 5], 10]", "input = [[2, 9], 10]")
    }

    fn meta_with(generator_text: &str, meta_text: &str) -> Meta {
        let mut meta = fixtures::parse(meta_text);
        meta.generator = Some(fixtures::parse_generator(generator_text));
        meta
    }

    fn shaped_generator(shape_table: &str) -> String {
        format!("{}{}", fixtures::generator_text(), shape_table)
    }

    /// Runs `check` and returns `(code, file, pointer)` triples, plus the report.
    fn run(
        meta: &Meta,
        files: &[(&str, &str)],
        retired: Option<&str>,
    ) -> (Vec<(String, String, Option<String>)>, Report) {
        let pack = Pack::with_text(files);
        let mut report = Report::new("count-pairs");
        check(meta, &pack, retired, &mut report);
        let found = report
            .diagnostics()
            .iter()
            .map(|d| (d.code.to_owned(), d.file.clone(), d.pointer.clone()))
            .collect();
        (found, report)
    }

    fn triple(code: &str, file: &str, pointer: &str) -> (String, String, Option<String>) {
        (code.to_owned(), file.to_owned(), Some(pointer.to_owned()))
    }

    const ROTATED_V1: &str =
        "[[rotated]]\nslug = \"count-pairs\"\npack_version = 1\nrotated_on = \"2026-12-11\"\n";

    // ---- parse_generator ----

    fn parse_codes(text: &str) -> (bool, bool, Vec<(String, Option<String>)>) {
        let mut report = Report::new("count-pairs");
        let generator = parse_generator(text, &mut report);
        let shaped = generator.as_ref().is_some_and(|g| g.shape.is_some());
        let found = report
            .diagnostics()
            .iter()
            .map(|d| (d.code.to_owned(), d.pointer.clone()))
            .collect();
        (generator.is_some(), shaped, found)
    }

    #[test]
    fn a_generator_without_a_shape_parses_with_no_diagnostics() {
        assert_eq!(
            parse_codes(&fixtures::generator_text()),
            (true, false, vec![])
        );
    }

    #[test]
    fn a_valid_shape_table_parses_into_the_generator() {
        assert_eq!(parse_codes(&shaped_generator(SHAPE)), (true, true, vec![]));
    }

    #[test]
    fn an_unknown_kind_is_shp_01_and_the_seed_settings_still_load() {
        let text = shaped_generator("\n[shape]\nkind = \"hexagon\"\nlist = 0\n");
        assert_eq!(
            parse_codes(&text),
            (
                true,
                false,
                vec![("SHP-01".to_owned(), Some("/shape/kind".to_owned()))]
            )
        );
    }

    #[test]
    fn an_unknown_shape_field_is_shp_01_at_that_field() {
        let text = shaped_generator("\n[shape]\nkind = \"rotated_sorted\"\nlist = 0\nlisst = 1\n");
        assert_eq!(
            parse_codes(&text),
            (
                true,
                false,
                vec![("SHP-01".to_owned(), Some("/shape/lisst".to_owned()))]
            )
        );
    }

    #[test]
    fn a_missing_shape_field_is_shp_01_at_that_field() {
        let text = shaped_generator("\n[shape]\nkind = \"rotated_sorted\"\n");
        assert_eq!(
            parse_codes(&text),
            (
                true,
                false,
                vec![("SHP-01".to_owned(), Some("/shape/list".to_owned()))]
            )
        );
    }

    #[test]
    fn a_shape_that_is_not_a_table_is_shp_01() {
        let text = format!("shape = 3\n{}", fixtures::generator_text());
        assert_eq!(
            parse_codes(&text),
            (
                true,
                false,
                vec![("SHP-01".to_owned(), Some("/shape".to_owned()))]
            )
        );
    }

    #[test]
    fn a_bad_seed_stays_gen_01_even_when_a_shape_is_present() {
        let text = shaped_generator(SHAPE).replace("seed = 1729", "seed = \"x\"");
        let (loaded, _, found) = parse_codes(&text);
        assert!(!loaded);
        assert_eq!(found, vec![("GEN-01".to_owned(), None)]);
    }

    #[test]
    fn a_toml_syntax_error_stays_gen_01() {
        let (loaded, _, found) = parse_codes("seed = = 1\n");
        assert!(!loaded);
        assert_eq!(found, vec![("GEN-01".to_owned(), None)]);
    }

    // ---- check ----

    #[test]
    fn a_pack_without_a_shape_gets_no_diagnostics_and_no_stage_marks() {
        let meta = meta_with(&fixtures::generator_text(), &shaped_meta_text());
        let (found, report) = run(&meta, &[], Some(""));
        assert_eq!(found, vec![]);
        assert!(report.checked().is_empty() && report.skipped().is_empty());
    }

    #[test]
    fn a_clean_shaped_pack_fires_nothing_and_checks_the_rotation_record() {
        let meta = meta_with(&shaped_generator(SHAPE), &shaped_meta_text());
        let hidden = "[[case]]\ninput = [[4, 5, 1], 5]\nexpected = 0\n";
        let ghosts = "[[ghost]]\nid = \"g\"\ninput = [[7], 7]\n";
        let (found, report) = run(
            &meta,
            &[("hidden.toml", hidden), ("known_ghosts.toml", ghosts)],
            Some(ROTATED_V1),
        );
        assert_eq!(found, vec![]);
        assert!(report.checked().contains(&"shape".to_owned()));
        assert_eq!(report.skipped(), Vec::<String>::new());
    }

    #[test]
    fn a_missing_parameter_number_is_shp_01_at_the_field() {
        let meta = meta_with(
            &shaped_generator("\n[shape]\nkind = \"rotated_sorted\"\nlist = 3\n"),
            &shaped_meta_text(),
        );
        let (found, _) = run(&meta, &[], Some(ROTATED_V1));
        assert_eq!(
            found,
            vec![triple("SHP-01", "generator.toml", "/shape/list")]
        );
    }

    #[test]
    fn a_parameter_of_the_wrong_type_is_shp_01_at_the_field() {
        let meta = meta_with(
            &shaped_generator("\n[shape]\nkind = \"rotated_sorted\"\nlist = 1\n"),
            &shaped_meta_text(),
        );
        let (found, _) = run(&meta, &[], Some(ROTATED_V1));
        assert_eq!(
            found,
            vec![triple("SHP-01", "generator.toml", "/shape/list")]
        );
    }

    #[test]
    fn a_shape_that_cannot_fit_the_schema_is_shp_02_and_stops_the_input_checks() {
        // The list and the target name the same parameter: the shape cannot fit.
        let meta = meta_with(
            &shaped_generator("\n[shape]\nkind = \"rotated_sorted\"\nlist = 0\ntarget = 0\n"),
            &shaped_meta_text(),
        );
        let hidden = "[[case]]\ninput = [[4, 4], 0]\nexpected = 0\n";
        let (found, _) = run(&meta, &[("hidden.toml", hidden)], Some(ROTATED_V1));
        assert_eq!(found, vec![triple("SHP-02", "generator.toml", "/shape")]);
    }

    #[test]
    fn a_sample_that_breaks_the_shape_is_shp_03_at_its_index() {
        let text = shaped_meta_text().replace("input = [[2, 9], 10]", "input = [[5, 5], 10]");
        let meta = meta_with(&shaped_generator(SHAPE), &text);
        let (found, _) = run(&meta, &[], Some(ROTATED_V1));
        assert_eq!(
            found,
            vec![triple("SHP-03", "meta.toml", "/samples/1/input")]
        );
    }

    #[test]
    fn a_curated_hidden_case_that_breaks_the_shape_is_shp_04_by_index_only() {
        let meta = meta_with(&shaped_generator(SHAPE), &shaped_meta_text());
        let hidden = "[[case]]\ninput = [[4, 5, 1], 5]\nexpected = 0\n\n[[case]]\ninput = [[44, 44], 0]\nexpected = 0\n";
        let (found, report) = run(&meta, &[("hidden.toml", hidden)], Some(ROTATED_V1));
        assert_eq!(
            found,
            vec![triple("SHP-04", "hidden.toml", "/case/1/input")]
        );
        let message = &report.diagnostics()[0].message;
        assert!(
            !message.contains("44"),
            "the message must not show the input: {message}"
        );
    }

    #[test]
    fn a_known_ghost_that_breaks_the_shape_is_shp_05_by_index_only() {
        let meta = meta_with(&shaped_generator(SHAPE), &shaped_meta_text());
        let ghosts = "[[ghost]]\nid = \"a\"\ninput = [[7], 7]\n\n[[ghost]]\nid = \"b\"\ninput = [[33, 33], 0]\n";
        let (found, report) = run(&meta, &[("known_ghosts.toml", ghosts)], Some(ROTATED_V1));
        assert_eq!(
            found,
            vec![triple("SHP-05", "known_ghosts.toml", "/ghost/1/input")]
        );
        let message = &report.diagnostics()[0].message;
        assert!(
            !message.contains("33"),
            "the message must not show the input: {message}"
        );
    }

    #[test]
    fn an_input_the_base_schema_already_refuses_is_left_to_its_own_code() {
        // A hidden input with a target of 999 breaks the schema, not only the shape.
        let meta = meta_with(&shaped_generator(SHAPE), &shaped_meta_text());
        let hidden = "[[case]]\ninput = [[4, 5, 1], 999]\nexpected = 0\n";
        let (found, _) = run(&meta, &[("hidden.toml", hidden)], Some(ROTATED_V1));
        assert_eq!(found, vec![]);
    }

    #[test]
    fn a_case_that_breaks_the_range_and_the_shape_is_still_checked_against_the_shape() {
        // Target 999 is outside the schema range, and the repeated 44 breaks the shape.
        // They are two facts, so the shape code must still fire (the case must not reach the fill).
        let text = shaped_meta_text().replace("input = [[2, 9], 10]", "input = [[5, 5], 999]");
        let meta = meta_with(&shaped_generator(SHAPE), &text);
        let hidden = "[[case]]\ninput = [[4, 5, 1], 5]\nexpected = 0\n\n[[case]]\ninput = [[44, 44], 999]\nexpected = 0\n";
        let ghosts = "[[ghost]]\nid = \"b\"\ninput = [[33, 33], 999]\n";
        let (found, _) = run(
            &meta,
            &[("hidden.toml", hidden), ("known_ghosts.toml", ghosts)],
            Some(ROTATED_V1),
        );
        assert_eq!(
            found,
            vec![
                triple("SHP-03", "meta.toml", "/samples/1/input"),
                triple("SHP-04", "hidden.toml", "/case/1/input"),
                triple("SHP-05", "known_ghosts.toml", "/ghost/0/input"),
            ]
        );
    }

    #[test]
    fn an_out_of_range_count_in_a_hidden_case_or_ghost_is_reported_not_a_panic() {
        // count = i64::MIN is outside the schema range and breaks the count_within shape.
        let text = shaped_meta_text()
            .replace("input = [[2, 9], 10]", "input = [[2, 9], 2]")
            .replace("input = [[3, 1, 2], 4]", "input = [[3, 1, 2], 2]")
            .replace("min_len = 0, max_len = 30", "min_len = 1, max_len = 30");
        let meta = meta_with(
            &shaped_generator("\n[shape]\nkind = \"count_within\"\nlist = 0\ncount = 1\n"),
            &text,
        );
        let hidden = "[[case]]\ninput = [[4, 5, 1], -9223372036854775808]\nexpected = 0\n";
        let ghosts = "[[ghost]]\nid = \"a\"\ninput = [[7], -9223372036854775808]\n";
        let (found, _) = run(
            &meta,
            &[("hidden.toml", hidden), ("known_ghosts.toml", ghosts)],
            Some(ROTATED_V1),
        );
        assert_eq!(
            found,
            vec![
                triple("SHP-04", "hidden.toml", "/case/0/input"),
                triple("SHP-05", "known_ghosts.toml", "/ghost/0/input"),
            ]
        );
    }

    #[test]
    fn a_case_of_the_wrong_type_is_left_to_the_schema_code_not_double_reported() {
        // A string target is a type error. The shape cannot read it, so only the schema codes speak.
        let meta = meta_with(&shaped_generator(SHAPE), &shaped_meta_text());
        let hidden = "[[case]]\ninput = [[44, 44], \"x\"]\nexpected = 0\n";
        let (found, _) = run(&meta, &[("hidden.toml", hidden)], Some(ROTATED_V1));
        assert_eq!(found, vec![]);
    }

    #[test]
    fn a_shape_without_a_rotation_record_for_this_version_is_shp_06() {
        let meta = meta_with(&shaped_generator(SHAPE), &shaped_meta_text());
        let other_version =
            "[[rotated]]\nslug = \"count-pairs\"\npack_version = 2\nrotated_on = \"2026-12-11\"\n";
        let other_slug =
            "[[rotated]]\nslug = \"other-pack\"\npack_version = 1\nrotated_on = \"2026-12-11\"\n";
        for retired in ["", other_version, other_slug] {
            let (found, _) = run(&meta, &[], Some(retired));
            assert_eq!(
                found,
                vec![triple("SHP-06", "generator.toml", "/shape")],
                "retired file: {retired:?}"
            );
        }
    }

    #[test]
    fn without_a_private_root_shp_06_is_skipped_and_reported_as_skipped() {
        let meta = meta_with(&shaped_generator(SHAPE), &shaped_meta_text());
        let (found, report) = run(&meta, &[], None);
        assert_eq!(found, vec![]);
        assert_eq!(report.skipped(), ["shape-rotation".to_owned()]);
        assert!(report.checked().contains(&"shape".to_owned()));
    }

    #[test]
    fn a_retired_file_that_does_not_parse_skips_shp_06_instead_of_passing_it() {
        let meta = meta_with(&shaped_generator(SHAPE), &shaped_meta_text());
        let (found, report) = run(&meta, &[], Some("[[rotated]\n"));
        assert_eq!(found, vec![]);
        assert_eq!(report.skipped(), ["shape-rotation".to_owned()]);
    }
}
