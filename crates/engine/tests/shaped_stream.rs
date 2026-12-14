//! The candidate stream and shrinker on shaped schemas, and the unshaped stream's pinned output.

use counterspell_engine::generate::{CandidateStream, GeneratorConfig, Origin};
use counterspell_engine::shrink::{shrink, Probe};
use counterspell_engine::{generator_version, Schema};
use serde_json::{json, Value};

fn tree_schema(max: usize) -> Schema {
    serde_json::from_value(json!({
        "type":"shaped",
        "base":{"type":"tuple","items":[
            {"type":"int_array","min_len":0,"max_len":max,"min":-9,"max":9},
            {"type":"int_array","min_len":0,"max_len":max,"min":-1,"max":max - 1},
            {"type":"int_array","min_len":0,"max_len":max,"min":-1,"max":max - 1}]},
        "shape":{"kind":"binary_tree","vals":0,"left":1,"right":2}
    }))
    .unwrap()
}

#[test]
fn the_unshaped_stream_is_unchanged_for_the_same_seed() {
    let schema: Schema = serde_json::from_value(json!({"type":"tuple","items":[
        {"type":"int_array","min_len":0,"max_len":6,"min":-9,"max":9},
        {"type":"int","min":-3,"max":3},
        {"type":"string","alphabet":"ab","min_len":0,"max_len":4}]}))
    .unwrap();
    let stream = CandidateStream::new(
        schema,
        12345,
        vec![json!([[1, 1], 0, "a"])],
        vec![json!([[2], 1, "b"])],
        GeneratorConfig::default(),
    );
    let all: Vec<_> = stream.take(400).collect();
    assert_eq!(all.len(), 400);
    assert_eq!(
        all.iter()
            .filter(|c| c.origin == Origin::Enumerated)
            .count(),
        150
    );
    // Hand-derived: the odometer walks the last parameter fastest over the tiny pools
    // ("", "a", "b", "aa", "ab", "ba", "bb") with the empty list and integer 0 first.
    let head: Vec<String> = all.iter().take(8).map(|c| c.value.to_string()).collect();
    assert_eq!(
        head,
        [
            r#"[[1,1],0,"a"]"#,
            r#"[[2],1,"b"]"#,
            r#"[[],0,""]"#,
            r#"[[],0,"a"]"#,
            r#"[[],0,"b"]"#,
            r#"[[],0,"aa"]"#,
            r#"[[],0,"ab"]"#,
            r#"[[],0,"ba"]"#,
        ]
    );
    // Pinned from the generator as it was before shapes existed.
    let generated: Vec<String> = all
        .iter()
        .skip(152)
        .take(6)
        .map(|c| c.value.to_string())
        .collect();
    assert_eq!(
        generated,
        [
            r#"[[-6],-3,""]"#,
            r#"[[2],0,"bb"]"#,
            r#"[[-6,1],-1,"bb"]"#,
            r#"[[],-2,"a"]"#,
            r#"[[-6],2,"ba"]"#,
            r#"[[3,-2],3,""]"#,
        ]
    );
}

#[test]
fn a_shaped_stream_yields_ghosts_samples_edge_inputs_then_built_inputs_all_valid() {
    let schema = tree_schema(12);
    let ghost = json!([[5, 6], [1, -1], [-1, -1]]);
    let sample = json!([[7], [-1], [-1]]);
    let broken = json!([[5, 6], [1, -1], [1, -1]]);
    let mut stream = CandidateStream::new(
        schema.clone(),
        99,
        vec![ghost.clone(), broken],
        vec![sample.clone()],
        GeneratorConfig::default(),
    );
    let first = stream.next().unwrap();
    assert_eq!((first.origin, first.value), (Origin::KnownGhost, ghost));
    let second = stream.next().unwrap();
    assert_eq!((second.origin, second.value), (Origin::Sample, sample));
    assert_eq!(stream.invalid_seeds_skipped(), 1);
    let rest: Vec<_> = stream.take(300).collect();
    let origins: Vec<Origin> = rest.iter().map(|c| c.origin).collect();
    let first_built = origins
        .iter()
        .position(|o| *o == Origin::Generated)
        .unwrap();
    assert!(origins[..first_built]
        .iter()
        .all(|o| *o == Origin::Enumerated));
    assert!(first_built > 3, "edge inputs come before built inputs");
    assert!(origins[first_built..]
        .iter()
        .all(|o| *o == Origin::Generated));
    for candidate in &rest {
        assert!(schema.contains(&candidate.value).is_ok());
    }
    let sizes: Vec<usize> = rest[..first_built]
        .iter()
        .map(|c| c.value[0].as_array().unwrap().len())
        .collect();
    assert_eq!(sizes[0], 0);
    assert!(sizes.contains(&1));
}

#[test]
fn a_shaped_stream_is_the_same_for_the_same_seed() {
    let again = |seed| -> Vec<Value> {
        CandidateStream::new(
            tree_schema(12),
            seed,
            vec![],
            vec![],
            GeneratorConfig::default(),
        )
        .take(120)
        .map(|c| c.value)
        .collect()
    };
    assert_eq!(again(5), again(5));
    assert_ne!(again(5), again(6));
}

#[test]
fn a_failing_thirty_node_tree_shrinks_to_three_valid_nodes() {
    let schema = tree_schema(30);
    let start = CandidateStream::new(
        schema.clone(),
        3,
        vec![],
        vec![],
        GeneratorConfig::default(),
    )
    .take(2000)
    .map(|c| c.value)
    .find(|value| value[0].as_array().unwrap().len() == 30)
    .expect("a 30-node tree is built");
    let mut probe = |value: &Value| {
        if value[0].as_array().unwrap().len() >= 3 {
            Probe::Keep
        } else {
            Probe::Reject
        }
    };
    let outcome = shrink(&schema, start.clone(), 300, &mut probe);
    assert_eq!(outcome.value[0].as_array().unwrap().len(), 3);
    assert!(schema.contains(&outcome.value).is_ok());
    for step in &outcome.report.steps {
        assert!(
            schema.contains(&step.input).is_ok(),
            "a recorded step broke the shape"
        );
    }
    assert!(outcome.report.evaluations <= 300);
}

#[test]
fn shaped_packs_report_generator_version_shape_one() {
    assert_eq!(generator_version(&tree_schema(5)), "shape-1");
    let plain: Schema = serde_json::from_value(json!({"type":"int","min":0,"max":3})).unwrap();
    assert_eq!(generator_version(&plain), "gen-1");
}
