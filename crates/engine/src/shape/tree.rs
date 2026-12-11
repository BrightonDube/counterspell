//! Builders for binary trees and rooted trees.

use super::{array_def, assemble, edge_rng, pick_size, shuffle, to_i64, Shape};
use crate::generate::{index_below, int_value, GeneratorConfig};
use crate::rng::SplitMix64;
use crate::schema::Schema;
use serde_json::{json, Value};

/// How the nodes of a tree are attached, drawn once per input.
#[derive(Clone, Copy)]
enum Layout {
    /// Each node picks any open child slot.
    Random,
    /// Every node is the left child of the one before it.
    LeftChain,
    /// Every node is the right child of the one before it.
    RightChain,
    /// Left, right, left, right down a single path.
    Zigzag,
    /// Level order: a full tree.
    Full,
}

const LAYOUTS: [Layout; 5] = [
    Layout::Random,
    Layout::LeftChain,
    Layout::RightChain,
    Layout::Zigzag,
    Layout::Full,
];

/// Builds the child links of an `n`-node tree rooted at `0`.
fn grow(count: usize, layout: Layout, rng: &mut SplitMix64) -> (Vec<i64>, Vec<i64>) {
    let mut left = vec![-1_i64; count];
    let mut right = vec![-1_i64; count];
    let mut open: Vec<(usize, bool)> = Vec::new();
    if count > 0 {
        open.push((0, true));
        open.push((0, false));
    }
    for node in 1..count {
        let (parent, as_left) = match layout {
            Layout::LeftChain => (node - 1, true),
            Layout::RightChain => (node - 1, false),
            Layout::Zigzag => (node - 1, node % 2 == 0),
            Layout::Full => ((node - 1) / 2, (node - 1) % 2 == 0),
            Layout::Random => {
                let pick = index_below(rng, open.len());
                open.swap_remove(pick)
            }
        };
        if as_left {
            left[parent] = to_i64(node);
        } else {
            right[parent] = to_i64(node);
        }
        if matches!(layout, Layout::Random) {
            open.push((node, true));
            open.push((node, false));
        }
    }
    (left, right)
}

/// A random renaming of nodes `1..count`. The root stays `0`.
fn renaming(count: usize, rng: &mut SplitMix64) -> Vec<usize> {
    let mut names: Vec<usize> = (0..count).collect();
    if count > 1 {
        shuffle(rng, &mut names[1..]);
    }
    names
}

fn rename_links(links: &[i64], names: &[usize]) -> Vec<i64> {
    let mut renamed = vec![-1_i64; links.len()];
    for (old, link) in links.iter().enumerate() {
        renamed[names[old]] = usize::try_from(*link).map_or(-1, |target| to_i64(names[target]));
    }
    renamed
}

pub(super) fn build(
    shape: &Shape,
    items: &[Schema],
    rng: &mut SplitMix64,
    cap: usize,
    config: &GeneratorConfig,
) -> Option<Value> {
    match shape {
        Shape::BinaryTree {
            vals,
            left,
            right,
            min_nodes,
            node_params,
        } => {
            let list = array_def(items, *vals).ok()?;
            let floor = min_nodes.unwrap_or(list.min_len).max(list.min_len);
            let count = pick_size(rng, floor, list.max_len, cap, config);
            let layout = LAYOUTS[index_below(rng, LAYOUTS.len())];
            let (mut lefts, mut rights) = grow(count, layout, rng);
            if rng.gen_bool(70) {
                let names = renaming(count, rng);
                lefts = rename_links(&lefts, &names);
                rights = rename_links(&rights, &names);
            }
            let values: Vec<i64> = (0..count)
                .map(|_| int_value(rng, list.min, list.max, config))
                .collect();
            let mut named = vec![
                (*vals, json!(values)),
                (*left, json!(lefts)),
                (*right, json!(rights)),
            ];
            for index in node_params {
                let node = rng.gen_range(0, to_i64(count) - 1);
                named.push((*index, json!(node)));
            }
            Some(assemble(items, named, rng, cap, config))
        }
        Shape::RootedTree { parent } => {
            let list = array_def(items, *parent).ok()?;
            let count = pick_size(rng, list.min_len, list.max_len, cap, config);
            let mode = index_below(rng, 3);
            let mut parents = vec![-1_i64; count];
            for (node, slot) in parents.iter_mut().enumerate().skip(1) {
                *slot = match mode {
                    0 => to_i64(index_below(rng, node)),
                    1 => to_i64(node - 1),
                    _ => 0,
                };
            }
            if rng.gen_bool(70) {
                let names = renaming(count, rng);
                parents = rename_links(&parents, &names);
            }
            Some(assemble(
                items,
                vec![(*parent, json!(parents))],
                rng,
                cap,
                config,
            ))
        }
        _ => None,
    }
}

/// Smallest and most extreme trees: size 0 when allowed, size 1, then chains, a zigzag and a full tree.
pub(super) fn edge_inputs(shape: &Shape, items: &[Schema]) -> Vec<Value> {
    let mut found = Vec::new();
    let mut rng = edge_rng();
    let config = GeneratorConfig::default();
    match shape {
        Shape::BinaryTree {
            vals,
            left,
            right,
            min_nodes,
            node_params,
        } => {
            let Ok(list) = array_def(items, *vals) else {
                return found;
            };
            let floor = min_nodes.unwrap_or(list.min_len).max(list.min_len);
            let sizes = [floor, 1, 3, 4, 7];
            for count in sizes {
                let count = count.clamp(floor, list.max_len);
                let layouts: &[Layout] = if count < 3 {
                    &[Layout::Random]
                } else {
                    &LAYOUTS
                };
                for layout in layouts {
                    let (lefts, rights) = grow(count, *layout, &mut rng);
                    let values: Vec<i64> = (0..count)
                        .map(|node| to_i64(node).clamp(list.min, list.max))
                        .collect();
                    let mut named = vec![
                        (*vals, json!(values)),
                        (*left, json!(lefts)),
                        (*right, json!(rights)),
                    ];
                    for index in node_params {
                        named.push((*index, json!(count.saturating_sub(1))));
                    }
                    found.push(assemble(items, named, &mut rng, 2, &config));
                }
            }
        }
        Shape::RootedTree { parent } => {
            let Ok(list) = array_def(items, *parent) else {
                return found;
            };
            for count in [list.min_len, 1, 4, 6] {
                let count = count.clamp(list.min_len, list.max_len);
                let chain: Vec<i64> = (0..count).map(|node| to_i64(node) - 1).collect();
                let mut star = vec![0_i64; count];
                if let Some(root) = star.first_mut() {
                    *root = -1;
                }
                for parents in [chain, star] {
                    found.push(assemble(
                        items,
                        vec![(*parent, json!(parents))],
                        &mut rng,
                        2,
                        &config,
                    ));
                }
            }
        }
        _ => {}
    }
    found
}
