//! Builders for rotated lists, intervals, mountains, ordered rows, counts and segments.

use super::{
    array_def, assemble, draw_distinct, edge_payload, edge_rng, int_def, matrix_def,
    mountain_lengths, payload, pick_size, to_i64, to_usize, value_width, ArrayDef, Shape,
};
use crate::generate::{index_below, int_value, GeneratorConfig};
use crate::rng::SplitMix64;
use crate::schema::Schema;
use serde_json::{json, Value};

/// How many values `min..=max` holds.
fn width(min: i64, max: i64) -> usize {
    value_width(min, max)
}

/// Top positions a mountain of `count` values can use inside a value range of `room` numbers.
///
/// A unique mountain already fits when `count <= room`, so any top works there.
fn allowed_tops(count: usize, room: usize, top_at_ends: bool, unique: bool) -> Vec<usize> {
    (0..count)
        .filter(|top| top_at_ends || (*top > 0 && top + 1 < count))
        .filter(|top| unique || (*top).max(count - 1 - *top) < room)
        .collect()
}

fn rotate(sorted: &[i64], by: usize) -> Vec<i64> {
    let mut rotated = sorted[by..].to_vec();
    rotated.extend_from_slice(&sorted[..by]);
    rotated
}

/// A target that is in the list about half the time and absent otherwise.
///
/// A present target is drawn only from the list values inside the target range, so
/// the target always stays inside its range.
fn pick_target(rng: &mut SplitMix64, list: &[i64], range: (i64, i64)) -> i64 {
    let present: Vec<i64> = list
        .iter()
        .copied()
        .filter(|value| (range.0..=range.1).contains(value))
        .collect();
    if !present.is_empty() && rng.gen_bool(50) {
        return present[index_below(rng, present.len())];
    }
    for _ in 0..20 {
        let candidate = rng.gen_range(range.0, range.1);
        if !list.contains(&candidate) {
            return candidate;
        }
    }
    (range.0..=range.1)
        .take(4096)
        .find(|value| !list.contains(value))
        .unwrap_or(range.0)
}

fn rows_value(rows: &[[i64; 2]]) -> Value {
    json!(rows)
}

/// The parameters that stay the same for the small edge inputs of a list shape.
fn mountain_edge(def: ArrayDef, count: usize, top: usize) -> Vec<i64> {
    let rise = to_i64(top);
    let fall = to_i64(count.saturating_sub(top + 1));
    let mut values = Vec::with_capacity(count);
    if def.unique {
        // The rising side takes the lowest values, the falling side the next ones, so no
        // value appears twice.
        let peak = def.min + rise + fall;
        for step in 0..rise {
            values.push(def.min + step);
        }
        values.push(peak);
        for step in 0..fall {
            values.push(peak - 1 - step);
        }
        return values;
    }
    let peak = (def.min + rise.max(fall)).min(def.max);
    for step in 0..top {
        values.push(peak - rise + to_i64(step));
    }
    values.push(peak);
    for step in 0..count.saturating_sub(top + 1) {
        values.push(peak - 1 - to_i64(step));
    }
    values
}

#[allow(clippy::too_many_lines)]
pub(super) fn build(
    shape: &Shape,
    items: &[Schema],
    rng: &mut SplitMix64,
    cap: usize,
    config: &GeneratorConfig,
) -> Option<Value> {
    match shape {
        Shape::RotatedSorted { list, target } => {
            let def = array_def(items, *list).ok()?;
            let room = def.max_len.min(width(def.min, def.max));
            let count = pick_size(rng, def.min_len, room.max(def.min_len), cap, config);
            let mut sorted = draw_distinct(rng, count, def.min, def.max);
            sorted.sort_unstable();
            let by = if count < 2 {
                0
            } else {
                match index_below(rng, 4) {
                    0 => 0,
                    1 => count - 1,
                    _ => index_below(rng, count),
                }
            };
            let rotated = rotate(&sorted, by);
            let mut named = vec![(*list, json!(rotated))];
            if let Some(index) = target {
                let range = int_def(items, *index).ok()?;
                named.push((*index, json!(pick_target(rng, &rotated, range))));
            }
            Some(assemble(items, named, rng, cap, config))
        }
        Shape::Intervals { rows } => {
            let def = matrix_def(items, *rows).ok()?;
            let count = pick_size(rng, def.min_rows, def.max_rows, cap, config);
            let mode = index_below(rng, 5);
            let mut out: Vec<[i64; 2]> = Vec::with_capacity(count);
            for position in 0..count {
                let row = match (mode, out.last().copied()) {
                    (1, _) => {
                        let at = int_value(rng, def.min, def.max, config);
                        [at, at]
                    }
                    (2, Some(before)) => {
                        [before[1], rng.gen_range(before[1], def.max.max(before[1]))]
                    }
                    (3, Some(before)) => {
                        let start = rng.gen_range(def.min, before[0]);
                        [start, rng.gen_range(before[1], def.max.max(before[1]))]
                    }
                    (4, Some(before)) if position > 0 => before,
                    _ => {
                        let a = int_value(rng, def.min, def.max, config);
                        let b = int_value(rng, def.min, def.max, config);
                        [a.min(b), a.max(b)]
                    }
                };
                out.push(row);
            }
            Some(assemble(
                items,
                vec![(*rows, rows_value(&out))],
                rng,
                cap,
                config,
            ))
        }
        Shape::Mountain { list, top_at_ends } => {
            let def = array_def(items, *list).ok()?;
            let lengths = mountain_lengths(def, *top_at_ends);
            let last = lengths.len().checked_sub(1)?;
            let count = lengths[pick_size(rng, 0, last, cap, config)];
            if count == 0 {
                return Some(assemble(items, vec![(*list, json!([]))], rng, cap, config));
            }
            let tops = allowed_tops(count, width(def.min, def.max), *top_at_ends, def.unique);
            let top = *tops.get(index_below(rng, tops.len()))?;
            let below = top.max(count - 1 - top);
            // A unique mountain needs `count - 1` different values under its peak.
            let needed = if def.unique { count - 1 } else { below };
            let peak_low = def.min + to_i64(needed);
            let peak = rng.gen_range(peak_low, def.max.max(peak_low));
            let (mut rising, mut falling) = if def.unique {
                let mut pool = draw_distinct(rng, count - 1, def.min, peak - 1);
                let falling = pool.split_off(top);
                (pool, falling)
            } else {
                let rising = draw_distinct(rng, top, def.min, peak - 1);
                let falling = draw_distinct(rng, count - 1 - top, def.min, peak - 1);
                (rising, falling)
            };
            rising.sort_unstable();
            falling.sort_unstable_by(|a, b| b.cmp(a));
            let mut values = rising;
            values.push(peak);
            values.extend(falling);
            Some(assemble(
                items,
                vec![(*list, json!(values))],
                rng,
                cap,
                config,
            ))
        }
        Shape::OrderedRows { rows, key_column } => {
            let def = matrix_def(items, *rows).ok()?;
            let count = pick_size(rng, def.min_rows, def.max_rows, cap, config);
            let cols = pick_size(
                rng,
                def.min_cols.max(key_column + 1),
                def.max_cols,
                cap,
                config,
            );
            let same_time = rng.gen_bool(25);
            let shared = int_value(rng, def.min, def.max, config);
            let mut table: Vec<Vec<i64>> = (0..count)
                .map(|_| {
                    (0..cols)
                        .map(|column| {
                            if same_time && column == *key_column {
                                shared
                            } else {
                                int_value(rng, def.min, def.max, config)
                            }
                        })
                        .collect()
                })
                .collect();
            table.sort_by_key(|row| row[*key_column]);
            Some(assemble(
                items,
                vec![(*rows, json!(table))],
                rng,
                cap,
                config,
            ))
        }
        Shape::CountWithin { list, count } => {
            let def = array_def(items, *list).ok()?;
            let range = int_def(items, *count).ok()?;
            let floor = def.min_len.max(to_usize(range.0)).max(1);
            let longest = def.feasible_max_len();
            if floor > longest {
                return None;
            }
            let length = pick_size(rng, floor, longest, cap, config);
            let values = payload(rng, def, length, config)?;
            let low = range.0.max(1);
            let high = range.1.min(to_i64(length)).max(low);
            let chosen = to_i64(pick_size(rng, to_usize(low), to_usize(high), cap, config));
            Some(assemble(
                items,
                vec![(*list, json!(values)), (*count, json!(chosen))],
                rng,
                cap,
                config,
            ))
        }
        Shape::Segments { lengths, flat } => {
            let parts = array_def(items, *lengths).ok()?;
            let cells = array_def(items, *flat).ok()?;
            let longest = to_i64(cells.feasible_max_len());
            let counts: Vec<usize> = (parts.min_len..=parts.max_len)
                .filter(|k| {
                    to_i64(*k).saturating_mul(parts.min) <= longest
                        && to_i64(*k).saturating_mul(parts.max) >= to_i64(cells.min_len)
                })
                .collect();
            let last = counts.len().checked_sub(1)?;
            let k = counts[pick_size(rng, 0, last, cap, config)];
            let mut sizes: Vec<i64> = Vec::with_capacity(k);
            let mut total = 0_i64;
            for slot in 0..k {
                let reserved = to_i64(k - 1 - slot).saturating_mul(parts.min);
                let room = (longest - total - reserved).min(parts.max);
                let size = int_value(rng, parts.min, room.max(parts.min), config);
                total += size;
                sizes.push(size);
            }
            for size in &mut sizes {
                if total >= to_i64(cells.min_len) {
                    break;
                }
                let add = (parts.max - *size).min(to_i64(cells.min_len) - total);
                *size += add;
                total += add;
            }
            let body = payload(rng, cells, to_usize(total), config)?;
            Some(assemble(
                items,
                vec![(*lengths, json!(sizes)), (*flat, json!(body))],
                rng,
                cap,
                config,
            ))
        }
        _ => None,
    }
}

/// Smallest and most extreme inputs for each sequence shape.
#[allow(clippy::too_many_lines)]
pub(super) fn edge_inputs(shape: &Shape, items: &[Schema]) -> Vec<Value> {
    let mut found = Vec::new();
    let mut rng = edge_rng();
    let config = GeneratorConfig::default();
    let mut push =
        |named: Vec<(usize, Value)>| found.push(assemble(items, named, &mut rng, 2, &config));
    match shape {
        Shape::RotatedSorted { list, target } => {
            let Ok(def) = array_def(items, *list) else {
                return found;
            };
            let Some(range) = target.map_or(Some((0, 0)), |index| int_def(items, index).ok())
            else {
                return found;
            };
            for wanted in [0_usize, 1, 2, 3, 5] {
                let count = wanted.clamp(def.min_len, def.max_len.min(width(def.min, def.max)));
                let start = 0_i64.clamp(def.min, def.max - to_i64(count.saturating_sub(1)));
                let sorted: Vec<i64> = (0..count).map(|step| start + to_i64(step)).collect();
                for by in [0, count.saturating_sub(1)] {
                    let rotated = if count == 0 {
                        Vec::new()
                    } else {
                        rotate(&sorted, by)
                    };
                    for wanted_target in [rotated.first().copied(), None] {
                        let mut named = vec![(*list, json!(rotated))];
                        if let Some(index) = target {
                            let present = wanted_target.unwrap_or_else(|| {
                                (range.0..=range.1)
                                    .take(4096)
                                    .find(|value| !rotated.contains(value))
                                    .unwrap_or(range.0)
                            });
                            named.push((*index, json!(present.clamp(range.0, range.1))));
                        }
                        push(named);
                    }
                }
            }
        }
        Shape::Intervals { rows } => {
            let Ok(def) = matrix_def(items, *rows) else {
                return found;
            };
            let at = 0_i64.clamp(def.min, def.max);
            let up = (at + 1).min(def.max);
            let layouts: Vec<Vec<[i64; 2]>> = vec![
                vec![],
                vec![[at, at]],
                vec![[at, up]],
                vec![[at, at]; 3],
                vec![[at, up], [up, up], [up, up]],
                vec![[def.min, def.max], [at, up]],
            ];
            for layout in layouts {
                if layout.len() >= def.min_rows && layout.len() <= def.max_rows {
                    push(vec![(*rows, rows_value(&layout))]);
                }
            }
        }
        Shape::Mountain { list, top_at_ends } => {
            let Ok(def) = array_def(items, *list) else {
                return found;
            };
            let lengths = mountain_lengths(def, *top_at_ends);
            for wanted in [0_usize, 1, 3, 4, 5] {
                let Some(count) = lengths
                    .iter()
                    .copied()
                    .filter(|n| *n <= wanted)
                    .max()
                    .or_else(|| lengths.first().copied())
                else {
                    continue;
                };
                if count == 0 {
                    push(vec![(*list, json!([]))]);
                    continue;
                }
                let allowed =
                    allowed_tops(count, width(def.min, def.max), *top_at_ends, def.unique);
                let wanted_tops = [count / 2, 0, count - 1];
                for top in wanted_tops.into_iter().filter(|top| allowed.contains(top)) {
                    push(vec![(*list, json!(mountain_edge(def, count, top)))]);
                }
            }
        }
        Shape::OrderedRows { rows, key_column } => {
            let Ok(def) = matrix_def(items, *rows) else {
                return found;
            };
            let cols = def.min_cols.max(key_column + 1);
            let cell = |row: usize, column: usize| {
                if column == *key_column {
                    to_i64(row).clamp(def.min, def.max)
                } else {
                    0_i64.clamp(def.min, def.max)
                }
            };
            for count in [0_usize, 1, 3] {
                for same in [false, true] {
                    if count == 0 && same {
                        continue;
                    }
                    let table: Vec<Vec<i64>> = (0..count)
                        .map(|row| {
                            (0..cols)
                                .map(|column| {
                                    if same && column == *key_column {
                                        0_i64.clamp(def.min, def.max)
                                    } else {
                                        cell(row, column)
                                    }
                                })
                                .collect()
                        })
                        .collect();
                    if count >= def.min_rows && count <= def.max_rows {
                        push(vec![(*rows, json!(table))]);
                    }
                }
            }
        }
        Shape::CountWithin { list, count } => {
            let (Ok(def), Ok(range)) = (array_def(items, *list), int_def(items, *count)) else {
                return found;
            };
            let floor = def.min_len.max(to_usize(range.0)).max(1);
            let longest = def.feasible_max_len();
            if floor > longest {
                return found;
            }
            for length in [1_usize, 3] {
                let length = length.clamp(floor, longest);
                let Some(values) = edge_payload(def, length) else {
                    continue;
                };
                for chosen in [1, to_i64(length)] {
                    if (range.0..=range.1).contains(&chosen) {
                        push(vec![(*list, json!(values)), (*count, json!(chosen))]);
                    }
                }
            }
        }
        Shape::Segments { lengths, flat } => {
            let (Ok(parts), Ok(cells)) = (array_def(items, *lengths), array_def(items, *flat))
            else {
                return found;
            };
            let longest = to_i64(cells.feasible_max_len());
            for k in [0_usize, 1, 2, 3] {
                let k = k.clamp(parts.min_len, parts.max_len);
                for size in [parts.min, (parts.min + 1).min(parts.max)] {
                    let total = to_i64(k) * size;
                    if total < to_i64(cells.min_len) || total > longest {
                        continue;
                    }
                    let Some(body) = edge_payload(cells, to_usize(total)) else {
                        continue;
                    };
                    push(vec![(*lengths, json!(vec![size; k])), (*flat, json!(body))]);
                }
            }
        }
        _ => {}
    }
    found
}
