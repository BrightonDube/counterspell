//! Shrink-move checks (T72): every structural move keeps the shape and is smaller.

use super::builder_checks::{arr, built, int, matrix, parts, shaped};
use crate::schema::Schema;
use crate::size::compare_size;
use serde_json::json;
use std::cmp::Ordering;

/// Counts (valid, invalid) moves over many built inputs, asserting each valid one is smaller.
fn survey(schema: &Schema) -> (usize, usize) {
    let (_, shape) = parts(schema);
    let (mut valid, mut invalid) = (0, 0);
    for seed in 0..150 {
        let value = built(schema, seed, 30);
        for step in shape.shrink_moves(&value) {
            if schema.contains(&step).is_ok() {
                valid += 1;
                assert_eq!(compare_size(&step, &value), Ordering::Less, "not smaller");
            } else {
                invalid += 1;
            }
        }
    }
    (valid, invalid)
}

#[test]
fn structural_removals_are_mostly_valid_and_every_valid_one_is_smaller() {
    let cases = [
        shaped(
            &[
                arr(0, 12, -9, 9),
                arr(0, 12, -1, 11),
                arr(0, 12, -1, 11),
                int(0, 11),
            ],
            &json!({"kind":"binary_tree","vals":0,"left":1,"right":2,"min_nodes":1,"node_params":[3]}),
        ),
        shaped(
            &[arr(0, 10, -1, 9)],
            &json!({"kind":"rooted_tree","parent":0}),
        ),
        shaped(
            &[arr(0, 10, 0, 60)],
            &json!({"kind":"rotated_sorted","list":0}),
        ),
        shaped(
            &[matrix((0, 8), 2, 0, 30)],
            &json!({"kind":"intervals","rows":0}),
        ),
        shaped(
            &[matrix((0, 8), 3, 0, 40)],
            &json!({"kind":"ordered_rows","rows":0,"key_column":0}),
        ),
        shaped(
            &[arr(0, 24, 0, 9), arr(0, 8, 1, 6)],
            &json!({"kind":"segments","lengths":1,"flat":0}),
        ),
        shaped(
            &[arr(1, 9, 0, 30), int(0, 12)],
            &json!({"kind":"count_within","list":0,"count":1}),
        ),
    ];
    for schema in &cases {
        let (valid, invalid) = survey(schema);
        assert!(valid > 100, "too few moves: {valid}");
        // A removal may only be refused by a length bound (the minimum node count,
        // a segment below its range), never by the shape itself.
        assert!(invalid <= valid / 2, "{invalid} invalid of {valid}");
    }
}

#[test]
fn graph_list_and_mountain_moves_keep_most_valid_steps() {
    let cases = [
        shaped(
            &[matrix((0, 15), 2, 0, 7), int(0, 8)],
            &json!({"kind":"dag","n":1,"edges":0}),
        ),
        shaped(
            &[int(0, 6), matrix((0, 10), 2, 0, 5), arr(0, 10, 0, 9)],
            &json!({"kind":"weighted_edges","n":0,"edges":1,"costs":2}),
        ),
        shaped(
            &[arr(1, 9, 0, 20), arr(1, 9, -1, 8)],
            &json!({"kind":"linked_list","next":1,"values":0,"end":"either"}),
        ),
        shaped(
            &[arr(0, 9, 0, 12)],
            &json!({"kind":"mountain","list":0,"top_at_ends":true}),
        ),
    ];
    for schema in &cases {
        let (valid, invalid) = survey(schema);
        assert!(valid > 50, "too few valid moves: {valid}");
        assert!(valid >= invalid, "{invalid} invalid of {valid}");
    }
}
