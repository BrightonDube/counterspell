//! Linked-list builder checks (T70).

use super::builder_checks::{arr, built, check_family, int, parts, run_of, shaped};
use super::walk;
use crate::schema::Schema;
use serde_json::{json, Value};

fn len_of(value: &Value) -> usize {
    value[1].as_array().map_or(0, Vec::len)
}

fn links_of(value: &Value) -> Vec<i64> {
    value[1]
        .as_array()
        .unwrap()
        .iter()
        .map(|link| link.as_i64().unwrap())
        .collect()
}

fn list(end: &str, stray: bool, min_len: usize) -> Schema {
    shaped(
        &[arr(min_len, 9, 0, 20), arr(min_len, 9, -1, 8)],
        &json!({"kind":"linked_list","next":1,"values":0,"end":end,"stray_cells":stray}),
    )
}

#[test]
fn every_end_mode_builds_valid_deterministic_lists_that_fill_the_largest_size() {
    check_family(&list("terminates", false, 0), &len_of, 9);
    check_family(&list("one_cycle", false, 1), &len_of, 9);
    check_family(&list("either", false, 0), &len_of, 9);
    check_family(&list("terminates", true, 0), &len_of, 9);
}

#[test]
fn terminates_always_ends_and_one_cycle_always_loops() {
    for seed in 0..500 {
        let value = built(&list("terminates", false, 0), seed, 30);
        let links = links_of(&value);
        if !links.is_empty() {
            assert!(walk(&links, 0).1);
        }
        let value = built(&list("one_cycle", false, 1), seed, 30);
        assert!(!walk(&links_of(&value), 0).1);
    }
}

#[test]
fn either_mode_makes_both_kinds() {
    let schema = list("either", false, 1);
    let runs = run_of(&schema, 4, 200);
    let ends = runs
        .iter()
        .filter(|value| walk(&links_of(value), 0).1)
        .count();
    assert!(ends > 10 && ends < 190, "either mode was one-sided: {ends}");
}

#[test]
fn without_stray_cells_every_cell_is_on_the_walk_and_with_them_some_are_not() {
    for seed in 0..300 {
        let value = built(&list("terminates", false, 1), seed, 30);
        let links = links_of(&value);
        assert_eq!(walk(&links, 0).0.len(), links.len());
    }
    let strayed = (0..300).any(|seed| {
        let links = links_of(&built(&list("terminates", true, 1), seed, 30));
        walk(&links, 0).0.len() < links.len()
    });
    assert!(strayed, "stray cells never appeared");
}

#[test]
fn value_list_has_the_same_length_as_the_link_list() {
    for seed in 0..300 {
        let value = built(&list("either", false, 0), seed, 30);
        assert_eq!(value[0].as_array().unwrap().len(), len_of(&value));
    }
}

#[test]
fn edge_inputs_hold_empty_single_cell_and_loops() {
    let schema = list("either", false, 0);
    let (base, shape) = parts(&schema);
    let edges = shape.edge_inputs(base);
    assert!(edges.iter().any(|value| len_of(value) == 0));
    assert!(edges.iter().any(|value| value[1] == json!([-1])));
    assert!(edges.iter().any(|value| value[1] == json!([0])));
    assert!(edges.iter().any(|value| value[1] == json!([1, 2, 0])));
    assert!(edges.iter().any(|value| value[1] == json!([1, 2, -1])));
}

fn two_heads() -> Schema {
    shaped(
        &[arr(1, 8, 0, 20), arr(1, 8, -1, 7), int(0, 7), int(0, 7)],
        &json!({"kind":"linked_list","next":1,"values":0,"head_param":2,"end":"terminates","second_head_param":3}),
    )
}

#[test]
fn two_walks_end_and_sometimes_share_a_tail_and_sometimes_do_not() {
    let schema = two_heads();
    check_family(&schema, &len_of, 8);
    let mut shared = 0;
    let mut apart = 0;
    for seed in 0..400 {
        let value = built(&schema, seed, 30);
        let links = links_of(&value);
        let first = walk(&links, usize::try_from(value[2].as_i64().unwrap()).unwrap()).0;
        let second = walk(&links, usize::try_from(value[3].as_i64().unwrap()).unwrap()).0;
        if second.iter().any(|cell| first.contains(cell)) {
            shared += 1;
        } else {
            apart += 1;
        }
    }
    assert!(shared > 20 && apart > 20, "shared {shared}, apart {apart}");
    let (base, shape) = parts(&schema);
    let edges = shape.edge_inputs(base);
    assert!(edges
        .iter()
        .any(|value| len_of(value) == 1 && value[2] == json!(0) && value[3] == json!(0)));
}

#[test]
fn a_fixed_head_stays_at_zero_after_renaming() {
    let schema = list("terminates", false, 1);
    // cell 0 always starts the walk; accepts() already requires it, so check that
    // the other cells really are renamed.
    let renamed = (0..200).any(|seed| {
        let links = links_of(&built(&schema, seed, 30));
        links.len() > 3 && links[0] != 1
    });
    assert!(renamed);
}
