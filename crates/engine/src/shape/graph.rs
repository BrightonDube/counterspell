//! Builders for simple graphs, DAGs and weighted edge lists.

use super::{
    array_def, assemble, edge_capacity, edge_rng, graph_node_counts, int_def, matrix_def,
    pick_size, shuffle, to_i64, Shape,
};
use crate::generate::{index_below, GeneratorConfig};
use crate::rng::SplitMix64;
use crate::schema::Schema;
use serde_json::{json, Value};
use std::collections::HashSet;

/// What kind of edge list a builder makes.
#[allow(
    clippy::struct_excessive_bools,
    reason = "each field is one independent rule of the edge list"
)]
#[derive(Clone, Copy)]
struct Rules {
    /// Edges go from an earlier to a later node in a hidden order.
    acyclic: bool,
    /// Edges are ordered pairs.
    directed: bool,
    connected: bool,
    self_loops: bool,
    parallel: bool,
}

/// Picks the node count from the counts the edge rows can support.
fn pick_nodes(
    rng: &mut SplitMix64,
    counts: &[usize],
    cap: usize,
    config: &GeneratorConfig,
) -> Option<usize> {
    let last = counts.len().checked_sub(1)?;
    let position = pick_size(rng, 0, last, cap, config);
    counts.get(position).copied()
}

/// Every allowed pair of distinct nodes (and loops), in a fixed order.
fn all_pairs(count: usize, ordered: bool, self_loops: bool) -> Vec<(usize, usize)> {
    let mut pairs = Vec::new();
    for from in 0..count {
        for to in 0..count {
            let keep = if from == to {
                self_loops
            } else {
                ordered || from < to
            };
            if keep {
                pairs.push((from, to));
            }
        }
    }
    pairs
}

/// Draws `wanted` pairs with no repeats.
fn distinct_pairs(
    rng: &mut SplitMix64,
    count: usize,
    wanted: usize,
    ordered: bool,
    self_loops: bool,
    first: &[(usize, usize)],
) -> Vec<(usize, usize)> {
    let mut chosen: Vec<(usize, usize)> = first.to_vec();
    let mut seen: HashSet<(usize, usize)> = first
        .iter()
        .map(|(a, b)| {
            if ordered {
                (*a, *b)
            } else {
                (*a.min(b), *a.max(b))
            }
        })
        .collect();
    let capacity = edge_capacity(count, ordered, self_loops, false);
    if wanted * 3 > capacity || capacity < 64 {
        let mut pool = all_pairs(count, ordered, self_loops);
        pool.retain(|pair| !seen.contains(pair));
        shuffle(rng, &mut pool);
        chosen.extend(pool.into_iter().take(wanted.saturating_sub(chosen.len())));
        return chosen;
    }
    while chosen.len() < wanted {
        let a = index_below(rng, count);
        let b = index_below(rng, count);
        if a == b && !self_loops {
            continue;
        }
        let pair = if ordered {
            (a, b)
        } else {
            (a.min(b), a.max(b))
        };
        if seen.insert(pair) {
            chosen.push(pair);
        }
    }
    chosen
}

/// A random spanning tree on `count` nodes as unordered pairs.
fn spanning_tree(rng: &mut SplitMix64, count: usize) -> Vec<(usize, usize)> {
    (1..count)
        .map(|node| (index_below(rng, node), node))
        .collect()
}

fn make_edges(
    rng: &mut SplitMix64,
    count: usize,
    wanted: usize,
    rules: Rules,
) -> Vec<(usize, usize)> {
    let tree = if rules.connected {
        spanning_tree(rng, count)
    } else {
        Vec::new()
    };
    let wanted = wanted.max(tree.len());
    let mut edges = if rules.parallel {
        let mut edges = tree.clone();
        while edges.len() < wanted {
            let a = index_below(rng, count);
            let mut b = index_below(rng, count);
            if a == b && !rules.self_loops {
                b = (a + 1) % count;
            }
            edges.push((a, b));
        }
        edges
    } else {
        distinct_pairs(
            rng,
            count,
            wanted,
            rules.directed && !rules.acyclic,
            rules.self_loops,
            &tree,
        )
    };
    if rules.acyclic {
        let mut order: Vec<usize> = (0..count).collect();
        shuffle(rng, &mut order);
        for edge in &mut edges {
            let (low, high) = (edge.0.min(edge.1), edge.0.max(edge.1));
            *edge = (order[low], order[high]);
        }
    } else if !rules.directed || !rules.parallel {
        // Random orientation for plain graphs; ordered pairs are already oriented.
        if !rules.directed {
            for edge in &mut edges {
                if rng.gen_bool(50) {
                    *edge = (edge.1, edge.0);
                }
            }
        }
    }
    shuffle(rng, &mut edges);
    edges
}

fn as_rows(edges: &[(usize, usize)]) -> Value {
    json!(edges
        .iter()
        .map(|(a, b)| [to_i64(*a), to_i64(*b)])
        .collect::<Vec<_>>())
}

pub(super) fn build(
    shape: &Shape,
    items: &[Schema],
    rng: &mut SplitMix64,
    cap: usize,
    config: &GeneratorConfig,
) -> Option<Value> {
    match shape {
        Shape::SimpleGraph {
            n,
            edges,
            connected,
        }
        | Shape::Dag {
            n,
            edges,
            connected,
        } => {
            let acyclic = matches!(shape, Shape::Dag { .. });
            let rules = Rules {
                acyclic,
                directed: acyclic,
                connected: *connected,
                self_loops: false,
                parallel: false,
            };
            let rows = matrix_def(items, *edges).ok()?;
            let counts = graph_node_counts(int_def(items, *n).ok()?, rows, *connected, &|count| {
                edge_capacity(count, false, false, false)
            });
            let count = pick_nodes(rng, &counts, cap, config)?;
            let floor = rows.min_rows.max(if *connected {
                count.saturating_sub(1)
            } else {
                0
            });
            let high = rows.max_rows.min(edge_capacity(count, false, false, false));
            let wanted = pick_size(rng, floor, high.max(floor), cap, config);
            let list = make_edges(rng, count, wanted, rules);
            Some(assemble(
                items,
                vec![(*n, json!(count)), (*edges, as_rows(&list))],
                rng,
                cap,
                config,
            ))
        }
        Shape::WeightedEdges {
            n,
            edges,
            costs,
            self_loops,
            parallel,
        } => {
            let rules = Rules {
                acyclic: false,
                directed: true,
                connected: false,
                self_loops: *self_loops,
                parallel: *parallel,
            };
            let rows = matrix_def(items, *edges).ok()?;
            let price = array_def(items, *costs).ok()?;
            let counts = graph_node_counts(int_def(items, *n).ok()?, rows, false, &|count| {
                edge_capacity(count, true, *self_loops, *parallel)
            });
            let count = pick_nodes(rng, &counts, cap, config)?;
            let high = rows
                .max_rows
                .min(edge_capacity(count, true, *self_loops, *parallel));
            let wanted = pick_size(rng, rows.min_rows, high.max(rows.min_rows), cap, config);
            let list = make_edges(rng, count, wanted, rules);
            let low = price.min.max(1);
            let top = if rng.gen_bool(40) {
                price.max.min(low + 2)
            } else {
                price.max
            };
            let weights: Vec<i64> = (0..list.len()).map(|_| rng.gen_range(low, top)).collect();
            Some(assemble(
                items,
                vec![
                    (*n, json!(count)),
                    (*edges, as_rows(&list)),
                    (*costs, json!(weights)),
                ],
                rng,
                cap,
                config,
            ))
        }
        _ => None,
    }
}

/// Smallest and most extreme graphs: no nodes, one node, a path, a star and a full graph.
pub(super) fn edge_inputs(shape: &Shape, items: &[Schema]) -> Vec<Value> {
    let (n, edges, costs, directed, acyclic, connected, self_loops, parallel) = match shape {
        Shape::SimpleGraph {
            n,
            edges,
            connected,
        } => (*n, *edges, None, false, false, *connected, false, false),
        Shape::Dag {
            n,
            edges,
            connected,
        } => (*n, *edges, None, true, true, *connected, false, false),
        Shape::WeightedEdges {
            n,
            edges,
            costs,
            self_loops,
            parallel,
        } => (
            *n,
            *edges,
            Some(*costs),
            true,
            false,
            false,
            *self_loops,
            *parallel,
        ),
        _ => return Vec::new(),
    };
    let (Ok(range), Ok(rows)) = (int_def(items, n), matrix_def(items, edges)) else {
        return Vec::new();
    };
    let counts = graph_node_counts(range, rows, connected, &|count| {
        edge_capacity(count, directed && !acyclic, self_loops, parallel)
    });
    let mut rng = edge_rng();
    let config = GeneratorConfig::default();
    let mut found = Vec::new();
    for wanted_nodes in [0_usize, 1, 2, 4, 5] {
        let Some(count) = counts
            .iter()
            .copied()
            .filter(|count| *count <= wanted_nodes)
            .max()
            .or_else(|| counts.first().copied())
        else {
            continue;
        };
        let mut shapes: Vec<Vec<(usize, usize)>> = Vec::new();
        let none: Vec<(usize, usize)> = Vec::new();
        let path: Vec<(usize, usize)> = (1..count).map(|node| (node - 1, node)).collect();
        let star: Vec<(usize, usize)> = (1..count).map(|node| (0, node)).collect();
        let full = all_pairs(count, directed && !acyclic, false);
        for candidate in [none, path, star, full] {
            let size = candidate.len();
            let fits =
                size >= rows.min_rows.max(if connected {
                    count.saturating_sub(1)
                } else {
                    0
                }) && size <= rows.max_rows
                    && (!connected || (count > 0 && size + 1 >= count));
            if fits && !shapes.contains(&candidate) {
                shapes.push(candidate);
            }
        }
        for list in shapes {
            let mut named = vec![(n, json!(count)), (edges, as_rows(&list))];
            if let Some(index) = costs {
                if let Ok(price) = array_def(items, index) {
                    let weights: Vec<i64> = (0..list.len())
                        .map(|position| to_i64(position + 1).clamp(price.min.max(1), price.max))
                        .collect();
                    named.push((index, json!(weights)));
                }
            }
            found.push(assemble(items, named, &mut rng, 2, &config));
        }
    }
    found
}
