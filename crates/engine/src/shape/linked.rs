//! Builder for linked lists given as a next-index list.

use super::{
    array_def, assemble, edge_payload, edge_rng, payload, pick_size, shuffle, to_i64, LinkEnd,
    Shape,
};
use crate::generate::{index_below, GeneratorConfig};
use crate::rng::SplitMix64;
use crate::schema::Schema;
use serde_json::{json, Value};

/// The plan for one list, written with abstract positions before they are renamed.
///
/// Walk 1 is positions `0..first`. A second walk (if any) is the `second_private`
/// positions after it, ending at `-1` or joining a cell of walk 1. Every other
/// position is a stray cell with its own link.
struct Plan {
    cells: usize,
    first: usize,
    /// The walk-1 position its last cell links back to, or `None` for `-1`.
    cycle_at: Option<usize>,
    /// How many private cells the second walk has, and where it ends.
    second: Option<(usize, Option<usize>)>,
    /// Links of the stray cells, in abstract positions.
    strays: Vec<i64>,
}

/// The finished list in real cell numbers.
struct Built {
    links: Vec<i64>,
    head: usize,
    second_head: Option<usize>,
}

fn realise(plan: &Plan, names: &[usize]) -> Built {
    let mut abstract_links = vec![-1_i64; plan.cells];
    for (position, slot) in abstract_links.iter_mut().enumerate().take(plan.first) {
        *slot = if position + 1 < plan.first {
            to_i64(position + 1)
        } else {
            plan.cycle_at.map_or(-1, to_i64)
        };
    }
    let mut second_head = None;
    let mut next_free = plan.first;
    if let Some((private, join)) = plan.second {
        for step in 0..private {
            abstract_links[plan.first + step] = if step + 1 < private {
                to_i64(plan.first + step + 1)
            } else {
                join.map_or(-1, to_i64)
            };
        }
        second_head = Some(if private > 0 {
            plan.first
        } else {
            join.unwrap_or(0)
        });
        next_free += private;
    }
    for (offset, link) in plan.strays.iter().enumerate() {
        abstract_links[next_free + offset] = *link;
    }
    let mut links = vec![-1_i64; plan.cells];
    for (position, link) in abstract_links.iter().enumerate() {
        links[names[position]] = usize::try_from(*link).map_or(-1, |target| to_i64(names[target]));
    }
    Built {
        links,
        head: names.first().copied().unwrap_or(0),
        second_head: second_head.map(|position| names[position]),
    }
}

/// The names of the abstract positions. Position `0` is the head.
fn naming(cells: usize, fixed_head: bool, shuffled: bool, rng: &mut SplitMix64) -> Vec<usize> {
    let mut names: Vec<usize> = (0..cells).collect();
    if shuffled {
        if fixed_head {
            if cells > 1 {
                shuffle(rng, &mut names[1..]);
            }
        } else {
            shuffle(rng, &mut names);
        }
    }
    names
}

pub(super) fn build(
    shape: &Shape,
    items: &[Schema],
    rng: &mut SplitMix64,
    cap: usize,
    config: &GeneratorConfig,
) -> Option<Value> {
    let Shape::LinkedList {
        next,
        values,
        head_param,
        end,
        stray_cells,
        second_head_param,
        ..
    } = shape
    else {
        return None;
    };
    let links = array_def(items, *next).ok()?;
    let value_def = match values {
        Some(index) => Some(array_def(items, *index).ok()?),
        None => None,
    };
    // A unique value list cannot be longer than its value range.
    let longest = value_def.map_or(links.max_len, |def| {
        links.max_len.min(def.feasible_max_len())
    });
    if longest < links.min_len {
        return None;
    }
    let cells = pick_size(rng, links.min_len, longest, cap, config);
    if cells == 0 {
        let mut named = vec![(*next, json!([]))];
        if let Some(index) = values {
            named.push((*index, json!([])));
        }
        return Some(assemble(items, named, rng, cap, config));
    }
    let first = if *stray_cells || second_head_param.is_some() {
        1 + index_below(rng, cells)
    } else {
        cells
    };
    let cycle_at = match end {
        LinkEnd::Terminates => None,
        LinkEnd::OneCycle => Some(index_below(rng, first)),
        LinkEnd::Either => rng.gen_bool(50).then(|| index_below(rng, first)),
    };
    let remaining = cells - first;
    let second = second_head_param.map(|_| {
        let private = if *stray_cells {
            index_below(rng, remaining + 1)
        } else {
            remaining
        };
        let join = if private == 0 || rng.gen_bool(60) {
            Some(index_below(rng, first))
        } else {
            None
        };
        (private, join)
    });
    let used = first + second.map_or(0, |(private, _)| private);
    let strays: Vec<i64> = (used..cells)
        .map(|_| rng.gen_range(-1, to_i64(cells) - 1))
        .collect();
    let plan = Plan {
        cells,
        first,
        cycle_at,
        second,
        strays,
    };
    let shuffled = rng.gen_bool(70);
    let names = naming(cells, head_param.is_none(), shuffled, rng);
    let built = realise(&plan, &names);
    let mut params = vec![(*next, json!(built.links))];
    if let Some(index) = values {
        let items_out = payload(rng, value_def?, cells, config)?;
        params.push((*index, json!(items_out)));
    }
    if let Some(index) = head_param {
        params.push((*index, json!(built.head)));
    }
    if let (Some(index), Some(head)) = (second_head_param, built.second_head) {
        params.push((*index, json!(head)));
    }
    Some(assemble(items, params, rng, cap, config))
}

/// Smallest and plainest lists: empty (when allowed), one cell, then chains,
/// a full loop, a self-loop at the tail and (for two heads) a shared tail.
pub(super) fn edge_inputs(shape: &Shape, items: &[Schema]) -> Vec<Value> {
    let Shape::LinkedList {
        next,
        values,
        head_param,
        end,
        second_head_param,
        ..
    } = shape
    else {
        return Vec::new();
    };
    let Ok(links) = array_def(items, *next) else {
        return Vec::new();
    };
    let mut rng = edge_rng();
    let config = GeneratorConfig::default();
    let mut found = Vec::new();
    for wanted in [0_usize, 1, 2, 3, 5] {
        let cells = wanted.clamp(links.min_len, links.max_len);
        if cells == 0 {
            let mut named = vec![(*next, json!([]))];
            if let Some(index) = values {
                named.push((*index, json!([])));
            }
            found.push(assemble(items, named, &mut rng, 2, &config));
            continue;
        }
        let mut variants: Vec<Plan> = Vec::new();
        let plain = |cycle_at: Option<usize>, second: Option<(usize, Option<usize>)>| {
            let first = cells - second.map_or(0, |(private, _)| private);
            Plan {
                cells,
                first,
                cycle_at,
                second,
                strays: Vec::new(),
            }
        };
        if second_head_param.is_some() {
            variants.push(plain(None, Some((0, Some(0)))));
            if cells > 1 {
                variants.push(plain(None, Some((1, Some(0)))));
                variants.push(plain(None, Some((1, None))));
            }
        } else {
            if matches!(end, LinkEnd::Terminates | LinkEnd::Either) {
                variants.push(plain(None, None));
            }
            if matches!(end, LinkEnd::OneCycle | LinkEnd::Either) {
                variants.push(plain(Some(0), None));
                variants.push(plain(Some(cells - 1), None));
            }
        }
        for plan in variants {
            let names: Vec<usize> = (0..cells).collect();
            let built = realise(&plan, &names);
            let mut params = vec![(*next, json!(built.links))];
            if let Some(index) = values {
                if let Ok(list) = array_def(items, *index) {
                    let Some(out) = edge_payload(list, cells) else {
                        continue;
                    };
                    params.push((*index, json!(out)));
                }
            }
            if let Some(index) = head_param {
                params.push((*index, json!(built.head)));
            }
            if let (Some(index), Some(head)) = (second_head_param, built.second_head) {
                params.push((*index, json!(head)));
            }
            found.push(assemble(items, params, &mut rng, 2, &config));
        }
    }
    found
}
