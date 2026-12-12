//! Generator check through the engine (GEN-01, GEN-02).

use crate::codes;
use crate::meta::{Generator, Meta};
use crate::report::{Diagnostic, Report};
use counterspell_engine::generate::{CandidateStream, GeneratorConfig};
use std::collections::BTreeSet;

/// Checks the seed and hidden count, then draws candidates from the engine's stream.
pub fn check(meta: &Meta, generator: Option<&Generator>, report: &mut Report) {
    let Some(generator) = generator else {
        return;
    };
    if generator.seed < 0 {
        report.push(Diagnostic::new(
            codes::GEN_01,
            "generator.toml",
            Some("/generator/seed"),
            "seed must be 0 to 2^63 - 1",
        ));
    }
    if !(5..=50).contains(&generator.hidden_count) {
        report.push(Diagnostic::new(
            codes::GEN_01,
            "generator.toml",
            Some("/generator/hidden_count"),
            "hidden_count must be 5 to 50",
        ));
    }
    let Ok(seed) = u64::try_from(generator.seed) else {
        return;
    };
    // An invalid schema is reported by MET-06. The engine stream cannot run on it.
    // A shape that does not fit is reported by the shape check (SHP-01, SHP-02).
    let schema = meta.effective_schema();
    if schema.check_definition().is_err() {
        return;
    }
    let mut stream = CandidateStream::new(
        schema.clone(),
        seed,
        Vec::new(),
        Vec::new(),
        GeneratorConfig::default(),
    );
    if !stream_is_clean(&schema, &mut stream) {
        report.push(Diagnostic::new(codes::GEN_02, "generator.toml", Some("/generator"), "the first 200 generated inputs include an invalid or repeated value, or the generator drew inputs the schema refuses (engine or schema bug)"));
    }
}

/// Walks the first 200 candidates. The stream hides a draw the schema refuses from the hunt,
/// so this also reads its rejected-draw counters: a refused fixed edge input or random draw
/// is a generator fault even when the stream still yields enough other values.
fn stream_is_clean(schema: &counterspell_engine::Schema, stream: &mut CandidateStream) -> bool {
    let mut unique = BTreeSet::new();
    let broken = stream.by_ref().take(200).any(|candidate| {
        schema.contains(&candidate.value).is_err() || !unique.insert(candidate.value.to_string())
    });
    !broken && stream.rejected_edges() == 0 && stream.rejected_draws() == 0
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fixtures;

    fn codes_for(meta: &Meta, generator_text: &str) -> Vec<String> {
        let generator = fixtures::parse_generator(generator_text);
        let mut report = Report::new("count-pairs");
        check(meta, Some(&generator), &mut report);
        report
            .diagnostics()
            .iter()
            .map(|d| d.code.to_owned())
            .collect()
    }

    #[test]
    fn valid_generator_has_no_codes() {
        assert_eq!(
            codes_for(
                &fixtures::parse(&fixtures::valid_text()),
                &fixtures::generator_text()
            ),
            Vec::<String>::new()
        );
    }

    #[test]
    fn a_shaped_generator_runs_gen_02_on_the_shaped_stream_and_fires_nothing() {
        let text = format!(
            "{}\n[shape]\nkind = \"rotated_sorted\"\nlist = 0\n",
            fixtures::generator_text()
        );
        let meta = fixtures::parse(&fixtures::valid_text());
        let generator = fixtures::parse_generator(&text);
        assert!(generator.shape.is_some());
        let mut with_shape = meta.clone();
        with_shape.generator = Some(generator.clone());
        let mut report = Report::new("count-pairs");
        check(&with_shape, Some(&generator), &mut report);
        assert_eq!(report.diagnostics().len(), 0);
        // The stream the check walked really was shaped: every input is a rotated list.
        let schema = with_shape.effective_schema();
        assert!(
            schema.check_definition().is_ok(),
            "the shape fits the fixture schema"
        );
        let stream = counterspell_engine::generate::CandidateStream::new(
            schema.clone(),
            1729,
            Vec::new(),
            Vec::new(),
            counterspell_engine::generate::GeneratorConfig::default(),
        );
        assert!(stream
            .take(200)
            .all(|candidate| schema.contains(&candidate.value).is_ok()));
    }

    fn stream_for(
        schema_json: &serde_json::Value,
    ) -> (counterspell_engine::Schema, CandidateStream) {
        let schema: counterspell_engine::Schema =
            serde_json::from_value(schema_json.clone()).expect("schema parses");
        let stream = CandidateStream::new(
            schema.clone(),
            1729,
            Vec::new(),
            Vec::new(),
            GeneratorConfig::default(),
        );
        (schema, stream)
    }

    #[test]
    fn a_stream_that_drops_every_random_draw_is_not_clean() {
        // The count (10 to 20) can never fit the list (1 to 5 long): no draw is valid.
        let (schema, mut stream) = stream_for(&serde_json::json!({
            "type":"shaped",
            "base":{"type":"tuple","items":[
                {"type":"int_array","min_len":1,"max_len":5,"min":0,"max":9},
                {"type":"int","min":10,"max":20}
            ]},
            "shape":{"kind":"count_within","list":0,"count":1}
        }));
        assert!(!stream_is_clean(&schema, &mut stream));
        assert!(stream.rejected_draws() > 0);
    }

    #[test]
    fn a_stream_that_drops_an_invalid_fixed_edge_input_is_not_clean() {
        // A rotated list is never sorted, so the sorted base list refuses the rotated edges.
        let (schema, mut stream) = stream_for(&serde_json::json!({
            "type":"shaped",
            "base":{"type":"tuple","items":[
                {"type":"int_array","min_len":2,"max_len":5,"min":0,"max":9,"sorted":true}
            ]},
            "shape":{"kind":"rotated_sorted","list":0}
        }));
        assert!(!stream_is_clean(&schema, &mut stream));
        assert!(stream.rejected_edges() > 0);
    }

    #[test]
    fn a_stream_with_only_valid_draws_is_clean() {
        let (schema, mut stream) = stream_for(&serde_json::json!({
            "type":"shaped",
            "base":{"type":"tuple","items":[
                {"type":"int_array","min_len":1,"max_len":5,"min":0,"max":9},
                {"type":"int","min":1,"max":5}
            ]},
            "shape":{"kind":"count_within","list":0,"count":1}
        }));
        assert!(stream_is_clean(&schema, &mut stream));
    }

    #[test]
    fn negative_seed_is_gen_01() {
        let text = fixtures::generator_text().replace("seed = 1729", "seed = -1");

        assert_eq!(
            codes_for(&fixtures::parse(&fixtures::valid_text()), &text),
            ["GEN-01"]
        );
    }

    #[test]
    fn hidden_count_of_four_is_gen_01() {
        let text = fixtures::generator_text().replace("hidden_count = 12", "hidden_count = 4");

        assert_eq!(
            codes_for(&fixtures::parse(&fixtures::valid_text()), &text),
            ["GEN-01"]
        );
    }

    #[test]
    fn hidden_count_of_fifty_one_is_gen_01() {
        let text = fixtures::generator_text().replace("hidden_count = 12", "hidden_count = 51");

        assert_eq!(
            codes_for(&fixtures::parse(&fixtures::valid_text()), &text),
            ["GEN-01"]
        );
    }

    #[test]
    fn invalid_schema_definition_never_reaches_the_engine_stream() {
        // The engine's stream panics on min > max, so the generator check must stop first.
        // MET-06 reports the broken range, and this stage adds nothing.
        let meta = fixtures::parse(
            &fixtures::valid_text().replace("min = -50, max = 50 }", "min = 50, max = -50 }"),
        );

        assert_eq!(
            codes_for(&meta, &fixtures::generator_text()),
            Vec::<String>::new()
        );
    }
}
