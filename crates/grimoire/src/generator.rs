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
    let stream = CandidateStream::new(
        schema.clone(),
        seed,
        Vec::new(),
        Vec::new(),
        GeneratorConfig::default(),
    );
    let mut unique = BTreeSet::new();
    let broken = stream.take(200).any(|candidate| {
        schema.contains(&candidate.value).is_err() || !unique.insert(candidate.value.to_string())
    });
    if broken {
        report.push(Diagnostic::new(codes::GEN_02, "generator.toml", Some("/generator"), "the first 200 generated inputs include an invalid or repeated value (engine or schema bug)"));
    }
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
