//! Shared checks that every shape builder must pass, plus the tree and graph cases.

use super::Shape;
use crate::generate::GeneratorConfig;
use crate::rng::SplitMix64;
use crate::schema::Schema;
use proptest::prelude::*;
use serde_json::{json, Value};

pub(super) fn arr(min_len: usize, max_len: usize, min: i64, max: i64) -> Value {
    json!({"type":"int_array","min_len":min_len,"max_len":max_len,"min":min,"max":max})
}

pub(super) fn int(min: i64, max: i64) -> Value {
    json!({"type":"int","min":min,"max":max})
}

pub(super) fn matrix(rows: (usize, usize), cols: usize, min: i64, max: i64) -> Value {
    json!({"type":"matrix","min_rows":rows.0,"max_rows":rows.1,"min_cols":cols,"max_cols":cols,"min":min,"max":max})
}

pub(super) fn shaped(items: &[Value], shape: &Value) -> Schema {
    let schema: Schema = serde_json::from_value(json!({
        "type":"shaped",
        "base":{"type":"tuple","items":items},
        "shape":shape
    }))
    .expect("schema parses");
    schema.check_definition().expect("definition fits");
    schema
}

pub(super) fn parts(schema: &Schema) -> (&Schema, &Shape) {
    match schema {
        Schema::Shaped { base, shape } => (base, shape),
        _ => panic!("not shaped"),
    }
}

/// One built input from `seed` at length cap `cap`.
pub(super) fn built(schema: &Schema, seed: u64, cap: usize) -> Value {
    let (base, shape) = parts(schema);
    let mut rng = SplitMix64::new(seed);
    shape
        .build(base, &mut rng, cap, &GeneratorConfig::default())
        .expect("a builder exists")
}

/// The first `count` inputs one generator builds, with the cap growing as in the stream.
pub(super) fn run_of(schema: &Schema, seed: u64, count: usize) -> Vec<Value> {
    let (base, shape) = parts(schema);
    let mut rng = SplitMix64::new(seed);
    (0..count)
        .map(|index| {
            shape
                .build(base, &mut rng, 2 + index / 8, &GeneratorConfig::default())
                .expect("a builder exists")
        })
        .collect()
}

/// The checks every family shares: validity, determinism, variety, edge inputs, filling.
pub(super) fn check_family(schema: &Schema, size_of: &dyn Fn(&Value) -> usize, largest: usize) {
    for seed in 0..2000_u64 {
        let value = built(schema, seed, 2 + usize::try_from(seed % 60).unwrap());
        assert!(
            schema.contains(&value).is_ok(),
            "seed {seed} built an input the shaped schema refuses"
        );
    }
    assert_eq!(run_of(schema, 7, 50), run_of(schema, 7, 50));
    assert_ne!(run_of(schema, 7, 50), run_of(schema, 8, 50));
    let (base, shape) = parts(schema);
    let edges = shape.edge_inputs(base);
    assert_ne!(edges, Vec::<Value>::new());
    for edge in &edges {
        assert!(schema.contains(edge).is_ok(), "an edge input is invalid");
    }
    let reached = (0..400_u64)
        .map(|seed| size_of(&built(schema, seed, 256)))
        .max()
        .unwrap_or(0);
    assert_eq!(reached, largest, "no input reached the largest schema size");
    let sizes: Vec<usize> = edges.iter().map(size_of).collect();
    assert!(sizes.contains(&1), "no edge input of size 1");
}

fn len_of(value: &Value, index: usize) -> usize {
    value[index].as_array().map_or(0, Vec::len)
}

fn binary(node_params: bool) -> Schema {
    let mut items = vec![arr(0, 12, -9, 9), arr(0, 12, -1, 11), arr(0, 12, -1, 11)];
    let mut shape = json!({"kind":"binary_tree","vals":0,"left":1,"right":2});
    if node_params {
        items.push(int(0, 11));
        items.push(int(0, 11));
        shape = json!({"kind":"binary_tree","vals":0,"left":1,"right":2,"min_nodes":1,"node_params":[3,4]});
    }
    shaped(&items, &shape)
}

#[test]
fn binary_tree_builder_is_valid_deterministic_and_fills_the_largest_size() {
    check_family(&binary(false), &|value| len_of(value, 0), 12);
    check_family(&binary(true), &|value| len_of(value, 0), 12);
}

#[test]
fn binary_tree_edge_inputs_hold_the_empty_tree_a_single_node_a_chain_and_a_full_tree() {
    let schema = binary(false);
    let (base, shape) = parts(&schema);
    let edges = shape.edge_inputs(base);
    assert!(edges.iter().any(|value| len_of(value, 0) == 0));
    assert!(edges.iter().any(|value| len_of(value, 0) == 1));
    let has_chain = edges.iter().any(|value| {
        let (l, r) = (value[1].as_array().unwrap(), value[2].as_array().unwrap());
        l.len() >= 3
            && l.iter().zip(r).all(|(a, b)| {
                (a.as_i64() == Some(-1)) != (b.as_i64() == Some(-1))
                    || (a.as_i64() == Some(-1) && b.as_i64() == Some(-1))
            })
    });
    let has_full = edges.iter().any(|value| {
        let (l, r) = (value[1].as_array().unwrap(), value[2].as_array().unwrap());
        l.len() >= 3 && l[0].as_i64() != Some(-1) && r[0].as_i64() != Some(-1)
    });
    assert!(has_chain && has_full);
    // A tree that must have a node starts at one node.
    let shared = binary(true);
    let (base, shape) = parts(&shared);
    assert!(shape
        .edge_inputs(base)
        .iter()
        .all(|value| len_of(value, 0) >= 1));
}

#[test]
fn binary_tree_relabelling_keeps_the_root_at_zero_and_varies_the_other_nodes() {
    let schema = binary(false);
    let runs = run_of(&schema, 3, 300);
    // Without relabelling, node 1 is always a child of the root; with it, sometimes not.
    let moved = runs.iter().any(|value| {
        let (l, r) = (value[1].as_array().unwrap(), value[2].as_array().unwrap());
        l.len() > 3 && l[0].as_i64() != Some(1) && r[0].as_i64() != Some(1)
    });
    assert!(moved, "node names were never shuffled");
}

#[test]
fn node_params_always_name_a_node() {
    let schema = binary(true);
    for seed in 0..500 {
        let value = built(&schema, seed, 40);
        let nodes = i64::try_from(len_of(&value, 0)).unwrap();
        for index in [3, 4] {
            let node = value[index].as_i64().unwrap();
            assert!((0..nodes).contains(&node));
        }
    }
}

#[test]
fn rooted_tree_builder_is_valid_deterministic_and_fills_the_largest_size() {
    let schema = shaped(
        &[arr(0, 10, -1, 9)],
        &json!({"kind":"rooted_tree","parent":0}),
    );
    check_family(&schema, &|value| len_of(value, 0), 10);
    let (base, shape) = parts(&schema);
    let edges = shape.edge_inputs(base);
    assert!(edges.iter().any(|value| len_of(value, 0) == 0));
    // a star and a chain both appear
    assert!(edges.iter().any(|value| value[0] == json!([-1, 0, 0, 0])));
    assert!(edges.iter().any(|value| value[0] == json!([-1, 0, 1, 2])));
}

fn graph(kind: &str, connected: bool) -> Schema {
    shaped(
        &[matrix((0, 15), 2, 0, 7), int(0, 8)],
        &json!({"kind":kind,"n":1,"edges":0,"connected":connected}),
    )
}

#[test]
fn graph_builders_are_valid_deterministic_and_fill_the_largest_size() {
    for kind in ["simple_graph", "dag"] {
        for connected in [false, true] {
            let schema = graph(kind, connected);
            // the largest node count is 8 (28 pairs allow 15 rows); size is the edge count
            check_family(&schema, &|value| len_of(value, 0), 15);
        }
    }
}

#[test]
fn graph_edge_inputs_hold_no_nodes_one_node_a_path_and_a_star() {
    let schema = graph("simple_graph", false);
    let (base, shape) = parts(&schema);
    let edges = shape.edge_inputs(base);
    assert!(edges.iter().any(|value| value[1] == json!(0)));
    assert!(edges.iter().any(|value| value[1] == json!(1)));
    assert!(edges
        .iter()
        .any(|value| value[0] == json!([[0, 1], [1, 2], [2, 3]])));
    assert!(edges
        .iter()
        .any(|value| value[0] == json!([[0, 1], [0, 2], [0, 3]])));
}

fn weighted(parallel: bool) -> Schema {
    shaped(
        &[int(0, 6), matrix((0, 10), 2, 0, 5), arr(0, 10, 0, 9)],
        &json!({"kind":"weighted_edges","n":0,"edges":1,"costs":2,"parallel":parallel}),
    )
}

#[test]
fn weighted_edges_builder_makes_positive_costs_and_fills_the_largest_size() {
    for parallel in [true, false] {
        let schema = weighted(parallel);
        check_family(&schema, &|value| len_of(value, 1), 10);
        for seed in 0..500 {
            let value = built(&schema, seed, 30);
            assert!(value[2]
                .as_array()
                .unwrap()
                .iter()
                .all(|cost| cost.as_i64().unwrap() >= 1));
        }
    }
    // repeated edges appear when they are allowed
    let schema = weighted(true);
    let repeated = (0..500).any(|seed| {
        let value = built(&schema, seed, 30);
        let rows = value[1].as_array().unwrap();
        rows.iter()
            .enumerate()
            .any(|(i, row)| rows[..i].contains(row))
    });
    assert!(repeated);
}

proptest! {
    #[test]
    fn tree_and_graph_inputs_are_valid_for_any_seed(seed in any::<u64>(), cap in 2_usize..80) {
        for schema in [binary(true), graph("dag", true), weighted(false)] {
            let value = built(&schema, seed, cap);
            prop_assert!(schema.contains(&value).is_ok());
        }
    }
}
