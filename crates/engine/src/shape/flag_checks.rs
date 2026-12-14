//! `sorted` and `unique` flags on the lists a shape fills (review fixes).
//!
//! Builders are called directly, so the stream's own schema check cannot hide a bad build.

use super::builder_checks::{int, parts, run_of};
use crate::schema::Schema;
use serde_json::{json, Value};

fn flagged(
    min_len: usize,
    max_len: usize,
    min: i64,
    max: i64,
    sorted: bool,
    unique: bool,
) -> Value {
    json!({"type":"int_array","min_len":min_len,"max_len":max_len,"min":min,"max":max,
        "sorted":sorted,"unique":unique})
}

fn plain(min_len: usize, max_len: usize, min: i64, max: i64) -> Value {
    flagged(min_len, max_len, min, max, false, false)
}

fn schema_of(items: &[Value], shape: &Value) -> Schema {
    serde_json::from_value(json!({
        "type":"shaped","base":{"type":"tuple","items":items},"shape":shape
    }))
    .expect("schema parses")
}

/// Every built input and every edge input must pass the whole shaped schema.
fn assert_builds_valid(schema: &Schema, label: &str) {
    schema.check_definition().expect("definition fits");
    let runs = run_of(schema, 3, 400);
    for (index, value) in runs.iter().enumerate() {
        assert!(
            schema.contains(value).is_ok(),
            "{label}: build {index} gave {value}, which the schema refuses"
        );
    }
    let (base, shape) = parts(schema);
    for edge in shape.edge_inputs(base) {
        assert!(
            schema.contains(&edge).is_ok(),
            "{label}: edge input {edge} is refused"
        );
    }
}

fn linked(values: Value, cells: (usize, usize)) -> Schema {
    schema_of(
        &[plain(cells.0, cells.1, -1, 8), values],
        &json!({"kind":"linked_list","next":0,"values":1,"end":"either"}),
    )
}

#[test]
fn linked_list_values_honour_sorted_and_unique() {
    let sorted_unique = linked(flagged(0, 6, 0, 20, true, true), (0, 6));
    assert_builds_valid(&sorted_unique, "sorted+unique");
    let sorted_only = linked(flagged(0, 6, -5, 5, true, false), (0, 6));
    assert_builds_valid(&sorted_only, "sorted");
}

#[test]
fn unique_linked_values_cap_the_list_at_the_value_range() {
    // Values 0..=2 hold three distinct numbers, so no list may have more than three cells.
    let schema = linked(flagged(0, 6, 0, 2, false, true), (0, 6));
    assert_builds_valid(&schema, "narrow unique values");
    for value in run_of(&schema, 4, 400) {
        assert!(value[1].as_array().unwrap().len() <= 3);
    }
}

#[test]
fn count_within_lists_honour_unique_and_sorted() {
    let schema = schema_of(
        &[flagged(1, 8, 0, 3, true, true), int(1, 8)],
        &json!({"kind":"count_within","list":0,"count":1}),
    );
    assert_builds_valid(&schema, "count_within unique+sorted");
    for value in run_of(&schema, 5, 400) {
        assert!(value[0].as_array().unwrap().len() <= 4);
    }
}

#[test]
fn count_within_refuses_declarations_a_unique_list_cannot_meet() {
    // The count must be at least 6, but a unique list holds at most four items.
    let high = schema_of(
        &[flagged(1, 8, 0, 3, false, true), int(6, 8)],
        &json!({"kind":"count_within","list":0,"count":1}),
    );
    assert!(high.check_definition().is_err());
}

#[test]
fn segment_flat_lists_honour_sorted_and_unique() {
    let schema = schema_of(
        &[plain(0, 4, 0, 3), flagged(0, 8, 0, 5, true, true)],
        &json!({"kind":"segments","lengths":0,"flat":1}),
    );
    assert_builds_valid(&schema, "segments unique+sorted");
    for value in run_of(&schema, 6, 400) {
        assert!(value[1].as_array().unwrap().len() <= 6);
    }
}

#[test]
fn segments_refuse_a_unique_flat_list_that_cannot_hold_the_lengths() {
    // Three segments of exactly three need nine cells, but six distinct values cap the list at six.
    let too_long = schema_of(
        &[plain(3, 3, 3, 3), flagged(0, 12, 0, 5, false, true)],
        &json!({"kind":"segments","lengths":0,"flat":1}),
    );
    assert!(too_long.check_definition().is_err());
}

#[test]
fn a_unique_mountain_has_no_value_twice() {
    let schema = schema_of(
        &[flagged(0, 8, 0, 12, false, true)],
        &json!({"kind":"mountain","list":0}),
    );
    assert_builds_valid(&schema, "unique mountain");
    let top_at_ends = schema_of(
        &[flagged(0, 8, 0, 12, false, true)],
        &json!({"kind":"mountain","list":0,"top_at_ends":true}),
    );
    assert_builds_valid(&top_at_ends, "unique mountain, top at ends");
}

#[test]
fn a_unique_mountain_is_capped_by_the_value_range() {
    // Values 0..=3 hold four distinct numbers, so a mountain has at most four cells.
    let schema = schema_of(
        &[flagged(0, 8, 0, 3, false, true)],
        &json!({"kind":"mountain","list":0}),
    );
    assert_builds_valid(&schema, "narrow unique mountain");
    for value in run_of(&schema, 8, 400) {
        assert!(value[0].as_array().unwrap().len() <= 4);
    }
}
