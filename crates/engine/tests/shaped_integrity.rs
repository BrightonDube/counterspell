//! Review fixes for the shaped candidate stream, `min_nodes`, shrinking and overflow safety.
//!
//! Every expected value is hand-derived from the rule the shape declares.

use counterspell_engine::generate::{CandidateStream, GeneratorConfig};
use counterspell_engine::shrink::{proposals, shrink, Probe};
use counterspell_engine::Schema;
use serde_json::{json, Value};

fn shaped(items: &Value, shape: &Value) -> Schema {
    serde_json::from_value(json!({
        "type":"shaped",
        "base":{"type":"tuple","items":items},
        "shape":shape
    }))
    .expect("schema parses")
}

fn arr(min_len: usize, max_len: usize, min: i64, max: i64) -> Value {
    json!({"type":"int_array","min_len":min_len,"max_len":max_len,"min":min,"max":max})
}

fn int(min: i64, max: i64) -> Value {
    json!({"type":"int","min":min,"max":max})
}

/// Every candidate of the stream must pass the whole shaped schema, and the stream must yield some.
fn assert_stream_valid(schema: &Schema, take: usize) -> usize {
    schema.check_definition().expect("definition fits");
    let stream = CandidateStream::new(
        schema.clone(),
        99,
        Vec::new(),
        Vec::new(),
        GeneratorConfig::default(),
    );
    let mut seen = 0;
    for candidate in stream.take(take) {
        assert!(
            schema.contains(&candidate.value).is_ok(),
            "the stream yielded {} which the schema refuses",
            candidate.value
        );
        seen += 1;
    }
    seen
}

// ---- 1. the candidate stream checks the whole schema ----

#[test]
fn rotated_list_fixed_to_one_cell_never_pairs_with_a_target_outside_the_target_range() {
    // The only list is [10]; the target range is exactly {0}. A present target would be 10,
    // which the range refuses, so every valid input is [[10], 0].
    let schema = shaped(
        &json!([arr(1, 1, 10, 10), int(0, 0)]),
        &json!({"kind":"rotated_sorted","list":0,"target":1}),
    );
    let seen = assert_stream_valid(&schema, 300);
    assert!(seen >= 1, "the stream yielded nothing");
}

#[test]
fn a_fixed_edge_input_that_breaks_a_base_range_is_dropped_by_the_stream() {
    // Segments with a flat list limited to values 5..=5. The fixed edge inputs count up from 0,
    // which breaks the cell range, so the stream has to drop them instead of yielding them.
    let schema = shaped(
        &json!([arr(0, 3, 0, 2), arr(0, 6, 5, 5)]),
        &json!({"kind":"segments","lengths":0,"flat":1}),
    );
    let seen = assert_stream_valid(&schema, 300);
    assert!(seen >= 1, "the stream yielded nothing");
}

// ---- 3. min_nodes ----

fn tree(min_nodes: usize) -> Schema {
    shaped(
        &json!([arr(0, 4, -9, 9), arr(0, 4, -1, 3), arr(0, 4, -1, 3)]),
        &json!({"kind":"binary_tree","vals":0,"left":1,"right":2,"min_nodes":min_nodes}),
    )
}

#[test]
fn a_tree_with_fewer_nodes_than_min_nodes_is_refused() {
    let schema = tree(2);
    assert!(schema.contains(&json!([[5], [-1], [-1]])).is_err());
    assert!(schema.contains(&json!([[5, 6], [1, -1], [-1, -1]])).is_ok());
}

#[test]
fn the_stream_yields_only_trees_with_at_least_min_nodes() {
    let seen = assert_stream_valid(&tree(3), 300);
    assert!(seen >= 10, "only {seen} candidates");
}

#[test]
fn shrinking_never_goes_below_min_nodes() {
    let schema = tree(2);
    let start = json!([[5, 6, 7], [1, -1, -1], [2, -1, -1]]);
    assert!(schema.contains(&start).is_ok());
    let outcome = shrink(&schema, start, 200, &mut |_| Probe::Keep);
    let nodes = outcome.value[0].as_array().unwrap().len();
    assert_eq!(nodes, 2, "shrunk to {}", outcome.value);
}

// ---- 7. panic and overflow safety ----

#[test]
fn proposals_for_an_invalid_tree_start_are_empty_instead_of_panicking() {
    // Node 0 points left at node 1, but there is only one node.
    let schema = shaped(
        &json!([arr(0, 3, -9, 9), arr(0, 3, -1, 2), arr(0, 3, -1, 2)]),
        &json!({"kind":"binary_tree","vals":0,"left":1,"right":2}),
    );
    let start = json!([[0], [1], [-1]]);
    assert!(schema.contains(&start).is_err());
    assert_eq!(proposals(&schema, &start).count(), 0);
    let outcome = shrink(&schema, start.clone(), 50, &mut |_| Probe::Keep);
    assert_eq!(outcome.value, start);
    assert_eq!(outcome.report.total_steps, 0);
}

#[test]
fn segment_lengths_that_overflow_a_64_bit_sum_are_refused_without_panicking() {
    // 1100 lengths of 2^53 - 1 add up to about 9.9e18, above i64::MAX (about 9.22e18).
    let top = 9_007_199_254_740_991_i64;
    let schema = shaped(
        &json!([arr(0, 1200, 0, top), arr(0, 10, 0, 9)]),
        &json!({"kind":"segments","lengths":0,"flat":1}),
    );
    let lengths = vec![top; 1100];
    assert!(schema.contains(&json!([lengths, []])).is_err());
}

#[test]
fn a_graph_on_a_huge_node_count_does_not_overflow_the_edge_capacity() {
    let top = 9_007_199_254_740_991_i64;
    let schema = shaped(
        &json!([int(top - 100, top), {"type":"matrix","min_rows":0,"max_rows":5,"min_cols":2,"max_cols":2,"min":0,"max":top}]),
        &json!({"kind":"simple_graph","n":0,"edges":1}),
    );
    // Either answer is fine; reaching the answer without a panic is the point.
    let _ = schema.check_definition();
}
