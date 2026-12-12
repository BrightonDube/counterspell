//! Smaller inputs that still follow the shape (CQO-59).
//!
//! Every move builds a candidate by editing the parameters the shape names.
//! The shrink loop still checks each candidate with `Schema::contains` and the
//! size metric, so a move that happens to break a rule is dropped there.

use super::{ints, pairs, to_i64, to_usize, Shape};
use serde_json::{json, Value};

fn with_params(params: &[Value], edits: Vec<(usize, Value)>) -> Value {
    let mut out = params.to_vec();
    for (index, value) in edits {
        if let Some(slot) = out.get_mut(index) {
            *slot = value;
        }
    }
    Value::Array(out)
}

fn without<T: Clone>(items: &[T], skip: usize) -> Vec<T> {
    items
        .iter()
        .enumerate()
        .filter(|(index, _)| *index != skip)
        .map(|(_, item)| item.clone())
        .collect()
}

/// Renumbers a link after cell `removed` is deleted: it drops to `fallback` if it pointed there.
fn relink(link: i64, removed: usize, fallback: i64) -> i64 {
    let removed = to_i64(removed);
    match link {
        l if l == removed => fallback,
        l if l > removed => l - 1,
        l => l,
    }
}

impl Shape {
    /// Valid inputs one structural step smaller than `value`.
    pub(crate) fn shrink_moves(&self, value: &Value) -> Vec<Value> {
        let Some(params) = value.as_array() else {
            return Vec::new();
        };
        // The moves walk structural links, so they need a value that follows the shape.
        if self.accepts(value).is_err() {
            return Vec::new();
        }
        match self {
            Self::BinaryTree {
                vals,
                left,
                right,
                node_params,
                ..
            } => binary_tree_moves(params, *vals, *left, *right, node_params),
            Self::RootedTree { parent } => rooted_tree_moves(params, *parent),
            Self::SimpleGraph { n, edges, .. } | Self::Dag { n, edges, .. } => {
                graph_moves(params, *n, *edges, None)
            }
            Self::WeightedEdges {
                n, edges, costs, ..
            } => graph_moves(params, *n, *edges, Some(*costs)),
            Self::RotatedSorted { list, .. } | Self::Mountain { list, .. } => {
                let Some(items) = params.get(*list).and_then(ints) else {
                    return Vec::new();
                };
                (0..items.len())
                    .map(|skip| with_params(params, vec![(*list, json!(without(&items, skip)))]))
                    .collect()
            }
            Self::Intervals { rows } | Self::OrderedRows { rows, .. } => {
                let Some(table) = params.get(*rows).and_then(Value::as_array) else {
                    return Vec::new();
                };
                (0..table.len())
                    .map(|skip| with_params(params, vec![(*rows, json!(without(table, skip)))]))
                    .collect()
            }
            Self::LinkedList {
                next,
                values,
                head_param,
                second_head_param,
                ..
            } => linked_moves(params, *next, *values, *head_param, *second_head_param),
            Self::CountWithin { list, count } => {
                let (Some(items), Some(chosen)) = (
                    params.get(*list).and_then(ints),
                    params.get(*count).and_then(Value::as_i64),
                ) else {
                    return Vec::new();
                };
                (0..items.len())
                    .map(|skip| {
                        let shorter = without(&items, skip);
                        let kept = chosen.min(to_i64(shorter.len()));
                        with_params(params, vec![(*list, json!(shorter)), (*count, json!(kept))])
                    })
                    .collect()
            }
            Self::Segments { lengths, flat } => segment_moves(params, *lengths, *flat),
        }
    }
}

fn binary_tree_moves(
    params: &[Value],
    vals: usize,
    left: usize,
    right: usize,
    node_params: &[usize],
) -> Vec<Value> {
    let (Some(values), Some(lefts), Some(rights)) = (
        params.get(vals).and_then(ints),
        params.get(left).and_then(ints),
        params.get(right).and_then(ints),
    ) else {
        return Vec::new();
    };
    let count = values.len();
    let mut moves = Vec::new();
    // Remove one leaf: it has no children and is not the root.
    for removed in (1..count).rev() {
        if lefts[removed] != -1 || rights[removed] != -1 {
            continue;
        }
        let fix = |links: &[i64]| -> Vec<i64> {
            without(links, removed)
                .into_iter()
                .map(|link| relink(link, removed, -1))
                .collect()
        };
        let mut edits = vec![
            (vals, json!(without(&values, removed))),
            (left, json!(fix(&lefts))),
            (right, json!(fix(&rights))),
        ];
        for index in node_params {
            if let Some(node) = params.get(*index).and_then(Value::as_i64) {
                edits.push((*index, json!(relink(node, removed, to_i64(removed) - 1))));
            }
        }
        moves.push(with_params(params, edits));
    }
    // Keep only the subtree under the root's left or right child.
    for child in [lefts.first(), rights.first()].into_iter().flatten() {
        let Ok(start) = usize::try_from(*child) else {
            continue;
        };
        let mut order = vec![start];
        let mut position = 0;
        while position < order.len() {
            let node = order[position];
            position += 1;
            for link in [lefts[node], rights[node]] {
                if let Ok(next) = usize::try_from(link) {
                    order.push(next);
                }
            }
        }
        let name = |link: i64| -> i64 {
            usize::try_from(link)
                .ok()
                .and_then(|node| order.iter().position(|seen| *seen == node))
                .map_or(-1, to_i64)
        };
        let mut edits = vec![
            (
                vals,
                json!(order.iter().map(|n| values[*n]).collect::<Vec<_>>()),
            ),
            (
                left,
                json!(order.iter().map(|n| name(lefts[*n])).collect::<Vec<_>>()),
            ),
            (
                right,
                json!(order.iter().map(|n| name(rights[*n])).collect::<Vec<_>>()),
            ),
        ];
        for index in node_params {
            let node = params.get(*index).and_then(Value::as_i64).unwrap_or(0);
            edits.push((*index, json!(name(node).max(0))));
        }
        moves.push(with_params(params, edits));
    }
    moves
}

fn rooted_tree_moves(params: &[Value], parent: usize) -> Vec<Value> {
    let Some(parents) = params.get(parent).and_then(ints) else {
        return Vec::new();
    };
    (1..parents.len())
        .rev()
        .filter(|removed| !parents.contains(&to_i64(*removed)))
        .map(|removed| {
            let fixed: Vec<i64> = without(&parents, removed)
                .into_iter()
                .map(|link| relink(link, removed, -1))
                .collect();
            with_params(params, vec![(parent, json!(fixed))])
        })
        .collect()
}

fn graph_moves(params: &[Value], n: usize, edges: usize, costs: Option<usize>) -> Vec<Value> {
    let (Some(rows), Some(count)) = (
        params.get(edges).and_then(pairs),
        params.get(n).and_then(Value::as_i64),
    ) else {
        return Vec::new();
    };
    let weights = costs.and_then(|index| params.get(index).and_then(ints));
    let as_value =
        |kept: &[(i64, i64)]| json!(kept.iter().map(|(a, b)| [*a, *b]).collect::<Vec<_>>());
    let mut moves = Vec::new();
    for skip in 0..rows.len() {
        let mut edits = vec![(edges, as_value(&without(&rows, skip)))];
        if let (Some(index), Some(list)) = (costs, &weights) {
            edits.push((index, json!(without(list, skip))));
        }
        moves.push(with_params(params, edits));
    }
    if count > 0 {
        let last = count - 1;
        let keep: Vec<usize> = (0..rows.len())
            .filter(|row| rows[*row].0 != last && rows[*row].1 != last)
            .collect();
        let kept_rows: Vec<(i64, i64)> = keep.iter().map(|row| rows[*row]).collect();
        let mut edits = vec![(n, json!(last)), (edges, as_value(&kept_rows))];
        if let (Some(index), Some(list)) = (costs, &weights) {
            edits.push((
                index,
                json!(keep.iter().map(|row| list[*row]).collect::<Vec<_>>()),
            ));
        }
        moves.push(with_params(params, edits));
    }
    moves
}

fn linked_moves(
    params: &[Value],
    next: usize,
    values: Option<usize>,
    head_param: Option<usize>,
    second_head_param: Option<usize>,
) -> Vec<Value> {
    let Some(links) = params.get(next).and_then(ints) else {
        return Vec::new();
    };
    let heads: Vec<usize> = [head_param, second_head_param]
        .into_iter()
        .flatten()
        .collect();
    let head_cells: Vec<i64> = heads
        .iter()
        .filter_map(|index| params.get(*index).and_then(Value::as_i64))
        .collect();
    let mut moves = Vec::new();
    for removed in (0..links.len()).rev() {
        let onward = links[removed];
        let is_head =
            (head_param.is_none() && removed == 0) || head_cells.contains(&to_i64(removed));
        if is_head || onward == to_i64(removed) {
            continue;
        }
        let fixed: Vec<i64> = without(&links, removed)
            .into_iter()
            .map(|link| {
                relink(
                    link,
                    removed,
                    if onward > to_i64(removed) {
                        onward - 1
                    } else {
                        onward
                    },
                )
            })
            .collect();
        let mut edits = vec![(next, json!(fixed))];
        if let Some(index) = values {
            if let Some(list) = params.get(index).and_then(ints) {
                edits.push((index, json!(without(&list, removed))));
            }
        }
        for index in &heads {
            if let Some(cell) = params.get(*index).and_then(Value::as_i64) {
                edits.push((*index, json!(relink(cell, removed, 0))));
            }
        }
        moves.push(with_params(params, edits));
    }
    moves
}

fn segment_moves(params: &[Value], lengths: usize, flat: usize) -> Vec<Value> {
    let (Some(parts), Some(cells)) = (
        params.get(lengths).and_then(ints),
        params.get(flat).and_then(ints),
    ) else {
        return Vec::new();
    };
    let mut moves = Vec::new();
    let mut start = 0_usize;
    for (segment, size) in parts.iter().enumerate() {
        let size = to_usize(*size);
        if start + size > cells.len() {
            break;
        }
        let mut shorter_parts = parts.clone();
        shorter_parts.remove(segment);
        let mut shorter_cells = cells.clone();
        shorter_cells.drain(start..start + size);
        moves.push(with_params(
            params,
            vec![
                (lengths, json!(shorter_parts)),
                (flat, json!(shorter_cells)),
            ],
        ));
        if size > 0 {
            let mut trimmed_parts = parts.clone();
            trimmed_parts[segment] -= 1;
            let mut trimmed_cells = cells.clone();
            trimmed_cells.remove(start + size - 1);
            moves.push(with_params(
                params,
                vec![
                    (lengths, json!(trimmed_parts)),
                    (flat, json!(trimmed_cells)),
                ],
            ));
        }
        start += size;
    }
    moves
}
