//! Sequence-shape builder checks (T71).

use super::builder_checks::{arr, built, check_family, int, matrix, parts, run_of, shaped};
use serde_json::{json, Value};

fn list_len(value: &Value, index: usize) -> usize {
    value[index].as_array().map_or(0, Vec::len)
}

fn numbers(value: &Value, index: usize) -> Vec<i64> {
    value[index]
        .as_array()
        .unwrap()
        .iter()
        .map(|item| item.as_i64().unwrap())
        .collect()
}

#[test]
fn rotated_sorted_is_valid_covers_both_extreme_rotations_and_the_target_both_ways() {
    let schema = shaped(
        &[arr(0, 10, 0, 60), int(-1, 60)],
        &json!({"kind":"rotated_sorted","list":0,"target":1}),
    );
    check_family(&schema, &|value| list_len(value, 0), 10);
    let runs = run_of(&schema, 5, 200);
    let rotation = |value: &Value| {
        let list = numbers(value, 0);
        (0..list.len()).find(|index| list[*index] == *list.iter().min().unwrap())
    };
    let early = &runs[..40];
    assert!(early
        .iter()
        .any(|value| list_len(value, 0) > 2 && rotation(value) == Some(0)));
    assert!(early
        .iter()
        .any(|value| list_len(value, 0) > 2 && rotation(value) == Some(list_len(value, 0) - 1)));
    let present = runs
        .iter()
        .filter(|value| numbers(value, 0).contains(&value[1].as_i64().unwrap()))
        .count();
    assert!(
        present > 30 && present < 190,
        "target was one-sided: {present}"
    );
    let (base, shape) = parts(&schema);
    let edges = shape.edge_inputs(base);
    assert!(edges.iter().any(|value| list_len(value, 0) == 0));
    assert!(edges
        .iter()
        .any(|value| value[0] == json!([3, 4, 5, 6, 7]) || value[0] == json!([2, 0, 1])));
}

#[test]
fn a_narrow_value_range_never_builds_a_list_it_cannot_hold() {
    let schema = shaped(
        &[arr(0, 10, 0, 4)],
        &json!({"kind":"rotated_sorted","list":0}),
    );
    for seed in 0..300 {
        assert!(list_len(&built(&schema, seed, 40), 0) <= 5);
    }
}

#[test]
fn intervals_never_reverse_and_include_equal_nested_and_touching_rows() {
    let schema = shaped(
        &[matrix((0, 8), 2, 0, 30)],
        &json!({"kind":"intervals","rows":0}),
    );
    check_family(&schema, &|value| list_len(value, 0), 8);
    let runs = run_of(&schema, 9, 300);
    let rows = |value: &Value| -> Vec<(i64, i64)> {
        value[0]
            .as_array()
            .unwrap()
            .iter()
            .map(|row| (row[0].as_i64().unwrap(), row[1].as_i64().unwrap()))
            .collect()
    };
    assert!(runs
        .iter()
        .any(|value| rows(value).iter().any(|(a, b)| a == b)));
    assert!(runs.iter().any(|value| rows(value)
        .windows(2)
        .any(|pair| pair[0].1 == pair[1].0 && pair[0].0 < pair[0].1)));
    assert!(runs.iter().any(|value| rows(value)
        .windows(2)
        .any(|pair| pair[1].0 <= pair[0].0 && pair[0].1 <= pair[1].1 && pair[0] != pair[1])));
}

#[test]
fn mountain_covers_both_ends_and_never_asks_for_a_length_the_range_cannot_fit() {
    let schema = shaped(
        &[arr(0, 9, 0, 6)],
        &json!({"kind":"mountain","list":0,"top_at_ends":true}),
    );
    // Nine values fit in 0..=6 only with the top near the middle, so long lists exist
    // and every one of them must still be a strict mountain (checked by `contains`).
    check_family(&schema, &|value| list_len(value, 0), 9);
    let narrow = shaped(
        &[arr(8, 8, 0, 6)],
        &json!({"kind":"mountain","list":0,"top_at_ends":true}),
    );
    for seed in 0..300 {
        let list = numbers(&built(&narrow, seed, 40), 0);
        assert_eq!(list.len(), 8);
        let top = list
            .iter()
            .position(|item| item == list.iter().max().unwrap())
            .unwrap();
        // 0..=6 holds seven values, so a top at either end would need eight.
        assert!((1..=6).contains(&top), "top at {top} cannot fit");
    }
    let runs = run_of(&schema, 2, 300);
    assert!(runs
        .iter()
        .any(|value| numbers(value, 0).len() > 1 && numbers(value, 0)[0] > numbers(value, 0)[1]));
    assert!(runs.iter().any(|value| {
        let list = numbers(value, 0);
        list.len() > 1 && list[list.len() - 1] > list[list.len() - 2]
    }));
    let inside = shaped(&[arr(0, 9, 0, 12)], &json!({"kind":"mountain","list":0}));
    for seed in 0..300 {
        let list = numbers(&built(&inside, seed, 40), 0);
        assert!(list.is_empty() || list.len() >= 3);
    }
}

#[test]
fn ordered_rows_allow_ties_and_all_events_at_one_time() {
    let schema = shaped(
        &[matrix((0, 8), 3, 0, 40)],
        &json!({"kind":"ordered_rows","rows":0,"key_column":0}),
    );
    check_family(&schema, &|value| list_len(value, 0), 8);
    let runs = run_of(&schema, 6, 300);
    let keys = |value: &Value| -> Vec<i64> {
        value[0]
            .as_array()
            .unwrap()
            .iter()
            .map(|row| row[0].as_i64().unwrap())
            .collect()
    };
    assert!(runs
        .iter()
        .any(|value| keys(value).windows(2).any(|pair| pair[0] == pair[1])));
    assert!(runs.iter().any(
        |value| keys(value).len() > 2 && keys(value).windows(2).all(|pair| pair[0] == pair[1])
    ));
}

#[test]
fn count_within_always_picks_between_one_and_the_length() {
    let schema = shaped(
        &[arr(1, 9, 0, 30), int(0, 12)],
        &json!({"kind":"count_within","list":0,"count":1}),
    );
    check_family(&schema, &|value| list_len(value, 0), 9);
    let runs = run_of(&schema, 1, 300);
    assert!(runs.iter().any(|value| value[1].as_i64() == Some(1)));
    assert!(runs.iter().any(|value| value[1].as_i64()
        == Some(i64::try_from(list_len(value, 0)).unwrap())
        && list_len(value, 0) > 2));
}

#[test]
fn segments_never_pass_the_flat_lists_largest_length() {
    let schema = shaped(
        &[arr(0, 24, 0, 9), arr(0, 8, 1, 6)],
        &json!({"kind":"segments","lengths":1,"flat":0}),
    );
    check_family(&schema, &|value| list_len(value, 0), 24);
    for seed in 0..1000 {
        let value = built(&schema, seed, 60);
        let total: i64 = numbers(&value, 1).iter().sum();
        assert_eq!(total, i64::try_from(list_len(&value, 0)).unwrap());
        assert!(total <= 24);
    }
}
