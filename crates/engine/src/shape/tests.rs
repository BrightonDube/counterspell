use super::{LinkEnd, Shape};
use crate::schema::Schema;
use serde_json::{json, Value};

fn shape(value: &Value) -> Shape {
    serde_json::from_value(value.clone()).expect("shape parses")
}

fn arr(min_len: usize, max_len: usize, min: i64, max: i64) -> Value {
    json!({"type":"int_array","min_len":min_len,"max_len":max_len,"min":min,"max":max})
}

fn int(min: i64, max: i64) -> Value {
    json!({"type":"int","min":min,"max":max})
}

fn matrix(rows: (usize, usize), cols: usize, min: i64, max: i64) -> Value {
    json!({"type":"matrix","min_rows":rows.0,"max_rows":rows.1,"min_cols":cols,"max_cols":cols,"min":min,"max":max})
}

fn shaped(items: &[Value], shape_json: &Value) -> Schema {
    serde_json::from_value(json!({
        "type":"shaped",
        "base":{"type":"tuple","items":items},
        "shape":shape_json
    }))
    .expect("shaped schema parses")
}

#[test]
fn every_declaration_example_parses() {
    let examples = [
        json!({"kind":"binary_tree","vals":0,"left":1,"right":2,"min_nodes":0,"node_params":[3,4]}),
        json!({"kind":"rooted_tree","parent":0}),
        json!({"kind":"simple_graph","n":2,"edges":0,"connected":false}),
        json!({"kind":"dag","n":2,"edges":0}),
        json!({"kind":"weighted_edges","n":2,"edges":0,"costs":1,"self_loops":false,"parallel":true}),
        json!({"kind":"rotated_sorted","list":0,"target":1}),
        json!({"kind":"intervals","rows":0}),
        json!({"kind":"linked_list","next":1,"values":0,"head":0,"end":"terminates","stray_cells":false,"second_head_param":2}),
        json!({"kind":"mountain","list":0,"top_at_ends":true}),
        json!({"kind":"ordered_rows","rows":0,"key_column":0}),
        json!({"kind":"count_within","list":0,"count":1}),
        json!({"kind":"segments","lengths":1,"flat":0}),
    ];
    for example in &examples {
        let parsed = shape(example);
        let back = serde_json::to_value(&parsed).unwrap();
        assert_eq!(shape(&back), parsed, "round trip for {example}");
    }
    assert!(matches!(
        shape(&examples[7]),
        Shape::LinkedList {
            end: LinkEnd::Terminates,
            ..
        }
    ));
}

#[test]
fn unknown_kind_and_unknown_field_are_errors() {
    assert!(serde_json::from_value::<Shape>(json!({"kind":"hexagon"})).is_err());
    assert!(
        serde_json::from_value::<Shape>(json!({"kind":"intervals","rows":0,"colour":"red"}))
            .is_err()
    );
}

#[test]
fn shaped_schema_round_trips_as_json() {
    let schema = shaped(
        &[matrix((0, 4), 2, 0, 9)],
        &json!({"kind":"intervals","rows":0}),
    );
    let text = serde_json::to_string(&schema).unwrap();
    assert!(text.contains(r#""type":"shaped""#));
    let back: Schema = serde_json::from_str(&text).unwrap();
    assert_eq!(back, schema);
    assert!(schema.check_definition().is_ok());
}

#[test]
fn unshaped_schemas_behave_as_before() {
    let plain: Schema =
        serde_json::from_value(json!({"type":"tuple","items":[arr(0,5,0,9)]})).unwrap();
    assert!(plain.contains(&json!([[3, 1, 2]])).is_ok());
    assert!(plain.check_definition().is_ok());
}

fn refuses(schema: &Schema, value: &Value, reason: &str) {
    let violation = schema.contains(value).expect_err("input must be refused");
    assert_eq!(violation.reason, reason, "for {value}");
    assert!(!violation.reason.contains(&value.to_string()));
}

#[test]
fn binary_tree_accepts_valid_and_refuses_each_break() {
    let schema = shaped(
        &[
            arr(0, 5, 0, 9),
            arr(0, 5, -1, 4),
            arr(0, 5, -1, 4),
            int(0, 4),
        ],
        &json!({"kind":"binary_tree","vals":0,"left":1,"right":2,"min_nodes":1,"node_params":[3]}),
    );
    assert!(schema.check_definition().is_ok());
    assert!(schema
        .contains(&json!([[5, 6, 7], [1, -1, -1], [2, -1, -1], 2]))
        .is_ok());
    assert!(schema.contains(&json!([[], [], [], 0])).is_err()); // a node parameter needs a node
                                                                // node 2 has two parents (both children of the root point at it)
    refuses(
        &schema,
        &json!([[5, 6, 7], [2, -1, -1], [2, -1, -1], 0]),
        "a node has two parents",
    );
    // node 2 has no parent
    refuses(
        &schema,
        &json!([[5, 6, 7], [1, -1, -1], [-1, -1, -1], 0]),
        "a node has no parent",
    );
    // nodes 1 and 2 point at each other and nothing reaches them
    refuses(
        &schema,
        &json!([[5, 6, 7], [-1, 2, -1], [-1, -1, 1], 0]),
        "a node is not reachable from the root",
    );
    refuses(
        &schema,
        &json!([[5, 6], [4, -1], [-1, -1], 0]),
        "a child index is out of range",
    );
    refuses(
        &schema,
        &json!([[5, 6], [-1, -1], [-1, -1], 0]),
        "a node has no parent",
    );
    refuses(
        &schema,
        &json!([[5, 6], [1, -1], [-1, -1], 2]),
        "a node parameter is not a node of the tree",
    );
    refuses(
        &schema,
        &json!([[5, 6], [1, -1], [-1], 0]),
        "the three lists differ in length",
    );
}

#[test]
fn rooted_tree_refuses_a_chain_that_misses_the_root() {
    let schema = shaped(
        &[arr(0, 5, -1, 4)],
        &json!({"kind":"rooted_tree","parent":0}),
    );
    assert!(schema.check_definition().is_ok());
    assert!(schema.contains(&json!([[-1, 0, 0, 1]])).is_ok());
    refuses(
        &schema,
        &json!([[-1, 2, 1]]),
        "a parent chain does not reach the root",
    );
    refuses(&schema, &json!([[-1, 1]]), "a node is its own parent");
    refuses(&schema, &json!([[0, 0]]), "the root must have parent -1");
}

#[test]
fn graphs_refuse_self_loops_repeats_cycles_and_gaps() {
    let simple = shaped(
        &[matrix((0, 6), 2, 0, 4), int(0, 5)],
        &json!({"kind":"simple_graph","n":1,"edges":0}),
    );
    assert!(simple.check_definition().is_ok());
    assert!(simple.contains(&json!([[[0, 1], [1, 2]], 3])).is_ok());
    refuses(
        &simple,
        &json!([[[1, 1]], 3]),
        "an edge joins a node to itself",
    );
    refuses(
        &simple,
        &json!([[[0, 1], [1, 0]], 3]),
        "an edge is repeated",
    );
    refuses(&simple, &json!([[[0, 3]], 3]), "an edge end is not a node");

    let dag = shaped(
        &[matrix((0, 6), 2, 0, 4), int(0, 5)],
        &json!({"kind":"dag","n":1,"edges":0,"connected":true}),
    );
    assert!(dag.contains(&json!([[[0, 1], [1, 2]], 3])).is_ok());
    refuses(
        &dag,
        &json!([[[0, 1], [1, 2], [2, 0]], 3]),
        "the edges contain a cycle",
    );
    refuses(&dag, &json!([[[0, 1]], 3]), "the graph is not connected");
}

#[test]
fn weighted_edges_need_positive_costs_one_per_edge() {
    let schema = shaped(
        &[int(0, 5), matrix((0, 4), 2, 0, 4), arr(0, 4, 0, 9)],
        &json!({"kind":"weighted_edges","n":0,"edges":1,"costs":2}),
    );
    assert!(schema.check_definition().is_ok());
    assert!(schema
        .contains(&json!([3, [[0, 1], [0, 1]], [2, 5]]))
        .is_ok());
    refuses(&schema, &json!([3, [[0, 1]], [0]]), "a cost is below 1");
    refuses(
        &schema,
        &json!([3, [[0, 1]], [1, 1]]),
        "there is not one cost per edge",
    );
    refuses(
        &schema,
        &json!([3, [[2, 2]], [1]]),
        "an edge joins a node to itself",
    );
}

#[test]
fn rotated_list_must_be_a_rotation_of_a_sorted_distinct_list() {
    let schema = shaped(
        &[arr(0, 6, 0, 20), int(-1, 20)],
        &json!({"kind":"rotated_sorted","list":0,"target":1}),
    );
    assert!(schema.check_definition().is_ok());
    for good in [
        json!([[]]),
        json!([[4]]),
        json!([[1, 2, 3]]),
        json!([[3, 4, 1, 2]]),
        json!([[4, 1, 2, 3]]),
    ] {
        let mut value = good.as_array().unwrap().clone();
        value.push(json!(2));
        assert!(schema.contains(&Value::Array(value)).is_ok());
    }
    refuses(
        &schema,
        &json!([[2, 1, 3], 1]),
        "the list is not a rotated sorted list",
    );
    refuses(
        &schema,
        &json!([[3, 1, 2, 4], 1]),
        "the list is not a rotated sorted list",
    );
    refuses(
        &schema,
        &json!([[1, 1, 2], 1]),
        "the list has a repeated number",
    );
}

#[test]
fn interval_ends_must_not_be_reversed() {
    let schema = shaped(
        &[matrix((0, 4), 2, 0, 9)],
        &json!({"kind":"intervals","rows":0}),
    );
    assert!(schema.contains(&json!([[[1, 1], [2, 5]]])).is_ok());
    refuses(
        &schema,
        &json!([[[1, 3], [5, 2]]]),
        "an interval ends before it starts",
    );
}

#[test]
fn linked_list_refuses_out_of_range_links_and_second_loops() {
    let terminating = shaped(
        &[arr(0, 5, 0, 9), arr(0, 5, -1, 9)],
        &json!({"kind":"linked_list","next":1,"values":0,"end":"terminates"}),
    );
    assert!(terminating.check_definition().is_ok());
    assert!(terminating
        .contains(&json!([[5, 6, 7], [1, 2, -1]]))
        .is_ok());
    assert!(terminating.contains(&json!([[], []])).is_ok());
    refuses(
        &terminating,
        &json!([[5, 6], [1, 7]]),
        "a link is out of range",
    );
    refuses(
        &terminating,
        &json!([[5, 6], [1, 0]]),
        "the walk does not end",
    );
    refuses(
        &terminating,
        &json!([[5, 6, 7], [1, -1, -1]]),
        "a cell is on no walk",
    );
    refuses(
        &terminating,
        &json!([[5], [-1, -1]]),
        "the value list and the link list differ in length",
    );

    let looping = shaped(
        &[arr(1, 5, 0, 9), arr(1, 5, -1, 4)],
        &json!({"kind":"linked_list","next":1,"values":0,"end":"one_cycle"}),
    );
    assert!(looping.contains(&json!([[5, 6, 7], [1, 2, 1]])).is_ok());
    refuses(
        &looping,
        &json!([[5, 6], [1, -1]]),
        "the walk does not loop",
    );

    let two_heads = shaped(
        &[arr(1, 5, 0, 9), arr(1, 5, -1, 4), int(0, 4), int(0, 4)],
        &json!({"kind":"linked_list","next":1,"values":0,"head_param":2,"end":"terminates","second_head_param":3}),
    );
    assert!(two_heads.check_definition().is_ok());
    assert!(two_heads
        .contains(&json!([[1, 2, 3], [2, 2, -1], 0, 1]))
        .is_ok());
    refuses(
        &two_heads,
        &json!([[1, 2, 3, 4], [-1, 2, 3, 2], 0, 1]),
        "a second walk loops",
    );
}

#[test]
fn mountain_needs_one_strict_top() {
    let schema = shaped(
        &[arr(0, 6, 0, 9)],
        &json!({"kind":"mountain","list":0,"top_at_ends":true}),
    );
    assert!(schema.check_definition().is_ok());
    for good in [
        json!([[]]),
        json!([[3]]),
        json!([[1, 4, 2]]),
        json!([[1, 2, 3]]),
        json!([[3, 2, 1]]),
    ] {
        assert!(schema.contains(&good).is_ok());
    }
    refuses(
        &schema,
        &json!([[2, 2, 2]]),
        "the list does not fall strictly after its top",
    );
    refuses(
        &schema,
        &json!([[1, 1, 3]]),
        "the list does not rise strictly to its top",
    );
    refuses(
        &schema,
        &json!([[1, 3, 3, 1]]),
        "the list does not fall strictly after its top",
    );
    refuses(
        &schema,
        &json!([[3, 1, 3]]),
        "the list does not fall strictly after its top",
    );
    let inside = shaped(&[arr(0, 6, 0, 9)], &json!({"kind":"mountain","list":0}));
    refuses(&inside, &json!([[1, 2, 3]]), "the top is at an end");
}

#[test]
fn ordered_rows_never_decrease_in_the_key_column() {
    let schema = shaped(
        &[matrix((0, 5), 2, 0, 9)],
        &json!({"kind":"ordered_rows","rows":0,"key_column":0}),
    );
    assert!(schema.contains(&json!([[[1, 9], [1, 0], [4, 4]]])).is_ok());
    refuses(
        &schema,
        &json!([[[3, 0], [2, 0]]]),
        "the key column decreases",
    );
}

#[test]
fn count_within_stays_between_one_and_the_list_length() {
    let schema = shaped(
        &[arr(1, 5, 0, 9), int(0, 9)],
        &json!({"kind":"count_within","list":0,"count":1}),
    );
    assert!(schema.check_definition().is_ok());
    assert!(schema.contains(&json!([[4, 5, 6], 3])).is_ok());
    refuses(
        &schema,
        &json!([[4, 5, 6], 4]),
        "the count is not between 1 and the list length",
    );
    refuses(
        &schema,
        &json!([[4, 5, 6], 0]),
        "the count is not between 1 and the list length",
    );
}

#[test]
fn segments_must_add_up_to_the_flat_length() {
    let schema = shaped(
        &[arr(0, 12, 0, 9), arr(0, 4, 0, 3)],
        &json!({"kind":"segments","lengths":1,"flat":0}),
    );
    assert!(schema.check_definition().is_ok());
    assert!(schema.contains(&json!([[1, 2, 3, 4, 5], [2, 3]])).is_ok());
    refuses(
        &schema,
        &json!([[1, 2, 3, 4, 5, 6], [2, 3]]),
        "the flat list is not as long as the segment lengths add up to",
    );
}

#[test]
fn check_definition_refuses_a_shape_that_cannot_fit() {
    // child indexes cannot reach the largest node
    let short = shaped(
        &[arr(0, 10, 0, 9), arr(0, 10, -1, 3), arr(0, 10, -1, 3)],
        &json!({"kind":"binary_tree","vals":0,"left":1,"right":2}),
    );
    assert!(short.check_definition().is_err());
    // unknown parameter
    let missing = shaped(
        &[matrix((0, 4), 2, 0, 9)],
        &json!({"kind":"intervals","rows":3}),
    );
    assert!(missing.check_definition().is_err());
    // wrong type
    let wrong = shaped(&[int(0, 9)], &json!({"kind":"rooted_tree","parent":0}));
    assert!(wrong.check_definition().is_err());
    // cost range with maximum below 1
    let costs = shaped(
        &[int(0, 5), matrix((0, 4), 2, 0, 4), arr(0, 4, -3, 0)],
        &json!({"kind":"weighted_edges","n":0,"edges":1,"costs":2}),
    );
    assert!(costs.check_definition().is_err());
    // a mountain longer than the value range allows, with one possible length
    let narrow = shaped(
        &[arr(8, 8, 0, 2)],
        &json!({"kind":"mountain","list":0,"top_at_ends":true}),
    );
    assert!(narrow.check_definition().is_err());
    // a count range that excludes 1 up to the list length
    let count = shaped(
        &[arr(1, 3, 0, 9), int(5, 9)],
        &json!({"kind":"count_within","list":0,"count":1}),
    );
    assert!(count.check_definition().is_err());
    // a shape on a non-tuple base
    let direct: Schema = serde_json::from_value(
        json!({"type":"shaped","base":arr(0,3,0,3),"shape":{"kind":"rooted_tree","parent":0}}),
    )
    .unwrap();
    assert!(direct.check_definition().is_err());
}

/// The validator splits shape-definition failures into "names a parameter that is not
/// there, or of the wrong type" (SHP-01) and "does not fit the ranges" (SHP-02).
/// `SchemaError::is_shape_reference` is what tells them apart.
#[test]
fn definition_errors_say_whether_they_name_a_missing_or_mistyped_parameter() {
    let base = |items: &[Value]| {
        serde_json::from_value::<Schema>(json!({"type":"tuple","items":items}))
            .expect("base parses")
    };
    // A rotated list on parameter 3 of a two-parameter tuple: the parameter does not exist.
    let missing = shape(&json!({"kind":"rotated_sorted","list":3}))
        .check_definition(&base(&[arr(0, 9, 0, 9), int(0, 9)]))
        .expect_err("parameter 3 does not exist");
    assert!(missing.is_shape_reference());
    // A rotated list on an integer parameter: the wrong type.
    let mistyped = shape(&json!({"kind":"rotated_sorted","list":1}))
        .check_definition(&base(&[arr(0, 9, 0, 9), int(0, 9)]))
        .expect_err("parameter 1 is not a list");
    assert!(mistyped.is_shape_reference());
    // A mountain longer than the value range allows: the parameters are right, the ranges are not.
    let too_wide = shape(&json!({"kind":"mountain","list":0,"top_at_ends":false}))
        .check_definition(&base(&[arr(5, 6, 0, 1)]))
        .expect_err("two values cannot make a mountain of 5");
    assert!(!too_wide.is_shape_reference());
}

// ---- out-of-range input from hidden cases and known ghosts (T74c) ----

const COUNT_REASON: &str = "the count is not between 1 and the list length";

#[test]
fn count_within_refuses_the_extreme_counts_without_overflowing() {
    let count_within = shape(&json!({"kind":"count_within","list":0,"count":1}));
    for count in [i64::MIN, i64::MIN + 1, i64::MAX, -1] {
        assert_eq!(
            count_within.accepts(&json!([[4, 5, 6], count])),
            Err(COUNT_REASON),
            "count {count}"
        );
    }
    assert_eq!(count_within.accepts(&json!([[4, 5, 6], 3])), Ok(()));
    assert_eq!(count_within.accepts(&json!([[4, 5, 6], 1])), Ok(()));
}

#[test]
fn a_huge_node_count_with_no_edges_is_refused_or_accepted_without_allocating() {
    let connected = shape(&json!({"kind":"dag","n":1,"edges":0,"connected":true}));
    let loose = shape(&json!({"kind":"dag","n":1,"edges":0,"connected":false}));
    let simple = shape(&json!({"kind":"simple_graph","n":1,"edges":0,"connected":true}));
    for nodes in [i64::MAX, 1_i64 << 40] {
        let input = json!([[], nodes]);
        assert_eq!(
            connected.accepts(&input),
            Err("the graph is not connected"),
            "{nodes}"
        );
        assert_eq!(
            simple.accepts(&input),
            Err("the graph is not connected"),
            "{nodes}"
        );
        // Without the connected rule the isolated nodes are valid: no vector is sized by them.
        assert_eq!(loose.accepts(&input), Ok(()), "{nodes}");
    }
}

#[test]
fn a_cycle_is_found_among_the_edge_ends_of_a_graph_with_a_huge_node_count() {
    let loose = shape(&json!({"kind":"dag","n":1,"edges":0,"connected":false}));
    assert_eq!(
        loose.accepts(&json!([[[0, 1], [1, 0]], i64::MAX])),
        Err("the edges contain a cycle")
    );
    assert_eq!(loose.accepts(&json!([[[0, 1], [1, 2]], i64::MAX])), Ok(()));
}

#[test]
fn a_connected_graph_with_too_few_edges_is_refused_before_any_state_is_built() {
    let connected = shape(&json!({"kind":"simple_graph","n":1,"edges":0,"connected":true}));
    // Five nodes need at least four edges.
    assert_eq!(
        connected.accepts(&json!([[[0, 1], [1, 2], [2, 3]], 5])),
        Err("the graph is not connected")
    );
    assert_eq!(
        connected.accepts(&json!([[[0, 1], [1, 2], [2, 3], [3, 4]], 5])),
        Ok(())
    );
    assert_eq!(connected.accepts(&json!([[], 1])), Ok(()));
    assert_eq!(connected.accepts(&json!([[], 0])), Ok(()));
}

#[test]
fn a_long_rooted_tree_chain_is_checked_in_linear_time() {
    let rooted = shape(&json!({"kind":"rooted_tree","parent":0}));
    let mut chain: Vec<i64> = vec![-1];
    chain.extend(0..49_999);
    assert_eq!(rooted.accepts(&json!([chain])), Ok(()));
    // A two-node loop that never reaches the root is still refused.
    assert_eq!(
        rooted.accepts(&json!([[-1, 2, 1]])),
        Err("a parent chain does not reach the root")
    );
    assert_eq!(
        rooted.accepts(&json!([[-1, 0, 3, 4, 2]])),
        Err("a parent chain does not reach the root")
    );
}
