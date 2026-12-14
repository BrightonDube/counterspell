//! Valid-shape inputs: a rule an input must follow beyond its plain schema.
//!
//! A [`Shape`] says, for example, "parameters 0, 1 and 2 form one binary tree".
//! A shaped schema (`Schema::Shaped`) accepts a value only when the base schema
//! accepts it and [`Shape::accepts`] accepts it. Builders (added family by
//! family in the sibling modules) make only inputs that follow the shape.
//!
//! Parameters are named by their position in the tuple. The base schema still
//! sets every length and value range. A shape adds structure, never a larger
//! range.

use crate::generate::{generate_value, index_below, int_value, pick_length, GeneratorConfig};
use crate::rng::SplitMix64;
use crate::schema::{Schema, SchemaError};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{HashMap, HashSet};

mod graph;
mod linked;
mod reduce;
mod sequence;
mod tree;

/// How a linked list's walk from its head may end.
#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LinkEnd {
    /// The walk always reaches a `-1` link.
    Terminates,
    /// The walk always ends by returning to a cell it already visited.
    OneCycle,
    /// Either of the two.
    Either,
}

/// The structure an input must follow. Parameter numbers count from `0`.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case", deny_unknown_fields)]
pub enum Shape {
    /// Three equal-length lists `vals`, `left`, `right` forming one binary tree rooted at `0`.
    BinaryTree {
        /// The parameter holding node values.
        vals: usize,
        /// The parameter holding left-child indexes (`-1` for none).
        left: usize,
        /// The parameter holding right-child indexes (`-1` for none).
        right: usize,
        /// The fewest nodes a tree may have (default: the schema's minimum length).
        #[serde(default)]
        min_nodes: Option<usize>,
        /// Integer parameters that are always a node index of the tree.
        #[serde(default)]
        node_params: Vec<usize>,
    },
    /// A parent list: `parent[0] = -1` and every other chain reaches `0`.
    RootedTree {
        /// The parameter holding the parent list.
        parent: usize,
    },
    /// A simple undirected graph: `n` nodes and an edge list.
    SimpleGraph {
        /// The node-count parameter.
        n: usize,
        /// The two-column edge matrix parameter.
        edges: usize,
        /// Whether the graph must be one connected piece.
        #[serde(default)]
        connected: bool,
    },
    /// A directed graph with no cycles.
    Dag {
        /// The node-count parameter.
        n: usize,
        /// The two-column edge matrix parameter.
        edges: usize,
        /// Whether the graph must be one piece when edge direction is ignored.
        #[serde(default)]
        connected: bool,
    },
    /// An edge list with one cost of at least `1` per edge.
    WeightedEdges {
        /// The node-count parameter.
        n: usize,
        /// The two-column edge matrix parameter.
        edges: usize,
        /// The cost list parameter, one cost per edge.
        costs: usize,
        /// Whether an edge may join a node to itself.
        #[serde(default)]
        self_loops: bool,
        /// Whether the same edge may appear more than once.
        #[serde(default = "default_true")]
        parallel: bool,
    },
    /// Distinct numbers sorted in increasing order, then rotated.
    RotatedSorted {
        /// The list parameter.
        list: usize,
        /// An optional integer parameter drawn half from the list, half absent.
        #[serde(default)]
        target: Option<usize>,
    },
    /// Rows `[start, end]` with `start <= end`.
    Intervals {
        /// The row matrix parameter.
        rows: usize,
    },
    /// A linked list as a next-index list.
    LinkedList {
        /// The next-index list parameter.
        next: usize,
        /// An optional value list parameter of the same length.
        #[serde(default)]
        values: Option<usize>,
        /// A fixed head index. Only `0` is supported.
        #[serde(default)]
        head: usize,
        /// An integer parameter that holds the head index instead of a fixed head.
        #[serde(default)]
        head_param: Option<usize>,
        /// How the walk from the head may end.
        end: LinkEnd,
        /// Whether cells outside every walk may exist.
        #[serde(default)]
        stray_cells: bool,
        /// An integer parameter holding a second head whose walk may join the first.
        #[serde(default)]
        second_head_param: Option<usize>,
    },
    /// Numbers that rise strictly to one top and then fall strictly.
    Mountain {
        /// The list parameter.
        list: usize,
        /// Whether the top may be the first or last position.
        #[serde(default)]
        top_at_ends: bool,
    },
    /// Rows sorted so one column never decreases.
    OrderedRows {
        /// The row matrix parameter.
        rows: usize,
        /// The column that never decreases.
        key_column: usize,
    },
    /// A count that is at least `1` and at most a list's length.
    CountWithin {
        /// The list parameter.
        list: usize,
        /// The integer count parameter.
        count: usize,
    },
    /// A list of segment lengths and a flat list whose length is their sum.
    Segments {
        /// The segment-length list parameter.
        lengths: usize,
        /// The flat list parameter.
        flat: usize,
    },
}

fn default_true() -> bool {
    true
}

// ---------------------------------------------------------------------------
// Small value helpers shared by every shape family.
// ---------------------------------------------------------------------------

pub(crate) fn to_i64(value: usize) -> i64 {
    i64::try_from(value).unwrap_or(i64::MAX)
}

pub(crate) fn to_usize(value: i64) -> usize {
    usize::try_from(value).unwrap_or(0)
}

/// `Some(index)` when `0 <= value < len`.
pub(crate) fn index_in(value: i64, len: usize) -> Option<usize> {
    usize::try_from(value).ok().filter(|index| *index < len)
}

pub(crate) fn ints(value: &Value) -> Option<Vec<i64>> {
    value.as_array()?.iter().map(Value::as_i64).collect()
}

pub(crate) fn pairs(value: &Value) -> Option<Vec<(i64, i64)>> {
    value
        .as_array()?
        .iter()
        .map(|row| {
            let cells = row.as_array()?;
            match cells.as_slice() {
                [first, second] => Some((first.as_i64()?, second.as_i64()?)),
                _ => None,
            }
        })
        .collect()
}

fn param(params: &[Value], index: usize) -> Result<&Value, &'static str> {
    params.get(index).ok_or("a named parameter is missing")
}

fn int_list(params: &[Value], index: usize) -> Result<Vec<i64>, &'static str> {
    ints(param(params, index)?).ok_or("expected a list of integers")
}

fn pair_list(params: &[Value], index: usize) -> Result<Vec<(i64, i64)>, &'static str> {
    pairs(param(params, index)?).ok_or("expected rows of two integers")
}

fn int_of(params: &[Value], index: usize) -> Result<i64, &'static str> {
    param(params, index)?
        .as_i64()
        .ok_or("expected an integer parameter")
}

impl Shape {
    /// Says whether `value` (a tuple of parameters) follows this shape.
    ///
    /// The base schema is checked separately. The reason is a fixed phrase and
    /// never contains the input.
    ///
    /// # Errors
    ///
    /// Returns a short plain reason when the value breaks the shape.
    pub fn accepts(&self, value: &Value) -> Result<(), &'static str> {
        let params = value.as_array().ok_or("expected a tuple array")?.as_slice();
        match self {
            Self::BinaryTree {
                vals,
                left,
                right,
                min_nodes,
                node_params,
            } => accept_binary_tree(params, *vals, *left, *right, *min_nodes, node_params),
            Self::RootedTree { parent } => accept_rooted_tree(params, *parent),
            Self::SimpleGraph {
                n,
                edges,
                connected,
            } => accept_graph(params, *n, *edges, false, *connected),
            Self::Dag {
                n,
                edges,
                connected,
            } => accept_graph(params, *n, *edges, true, *connected),
            Self::WeightedEdges {
                n,
                edges,
                costs,
                self_loops,
                parallel,
            } => accept_weighted(params, *n, *edges, *costs, *self_loops, *parallel),
            Self::RotatedSorted { list, .. } => accept_rotated(params, *list),
            Self::Intervals { rows } => accept_intervals(params, *rows),
            Self::LinkedList {
                next,
                values,
                head_param,
                end,
                stray_cells,
                second_head_param,
                ..
            } => accept_linked(
                params,
                &LinkedSpec {
                    next: *next,
                    values: *values,
                    head_param: *head_param,
                    end: *end,
                    stray_cells: *stray_cells,
                    second_head_param: *second_head_param,
                },
            ),
            Self::Mountain { list, top_at_ends } => accept_mountain(params, *list, *top_at_ends),
            Self::OrderedRows { rows, key_column } => {
                accept_ordered_rows(params, *rows, *key_column)
            }
            Self::CountWithin { list, count } => accept_count_within(params, *list, *count),
            Self::Segments { lengths, flat } => accept_segments(params, *lengths, *flat),
        }
    }
}

fn accept_binary_tree(
    params: &[Value],
    vals: usize,
    left: usize,
    right: usize,
    min_nodes: Option<usize>,
    node_params: &[usize],
) -> Result<(), &'static str> {
    let values = int_list(params, vals)?;
    let lefts = int_list(params, left)?;
    let rights = int_list(params, right)?;
    let count = values.len();
    if lefts.len() != count || rights.len() != count {
        return Err("the three lists differ in length");
    }
    if count < min_nodes.unwrap_or(0) {
        return Err("the tree has fewer nodes than min_nodes");
    }
    for index in node_params {
        let node = int_of(params, *index)?;
        if index_in(node, count).is_none() {
            return Err("a node parameter is not a node of the tree");
        }
    }
    if count == 0 {
        return Ok(());
    }
    let mut parents = vec![0_u8; count];
    for child in lefts.iter().chain(&rights) {
        if *child == -1 {
            continue;
        }
        let slot = index_in(*child, count).ok_or("a child index is out of range")?;
        if slot == 0 {
            return Err("the root is a child");
        }
        parents[slot] = parents[slot].saturating_add(1);
    }
    if parents[1..].iter().any(|seen| *seen > 1) {
        return Err("a node has two parents");
    }
    if parents[1..].contains(&0) {
        return Err("a node has no parent");
    }
    let mut reached = vec![false; count];
    let mut stack = vec![0_usize];
    reached[0] = true;
    let mut total = 1;
    while let Some(node) = stack.pop() {
        for child in [lefts[node], rights[node]] {
            if let Some(slot) = index_in(child, count) {
                if !reached[slot] {
                    reached[slot] = true;
                    total += 1;
                    stack.push(slot);
                }
            }
        }
    }
    if total == count {
        Ok(())
    } else {
        Err("a node is not reachable from the root")
    }
}

fn accept_rooted_tree(params: &[Value], parent: usize) -> Result<(), &'static str> {
    let parents = int_list(params, parent)?;
    let count = parents.len();
    if count == 0 {
        return Ok(());
    }
    if parents[0] != -1 {
        return Err("the root must have parent -1");
    }
    for (node, up) in parents.iter().enumerate().skip(1) {
        let slot = index_in(*up, count).ok_or("a parent index is out of range")?;
        if slot == node {
            return Err("a node is its own parent");
        }
    }
    // Each node is walked once: a node is `Good` when its chain is known to reach the root.
    let mut state = vec![ChainState::Unseen; count];
    state[0] = ChainState::Good;
    let mut path: Vec<usize> = Vec::new();
    for start in 1..count {
        let mut here = start;
        while state[here] == ChainState::Unseen {
            state[here] = ChainState::OnPath;
            path.push(here);
            here = to_usize(parents[here]);
        }
        if state[here] == ChainState::OnPath {
            return Err("a parent chain does not reach the root");
        }
        for node in path.drain(..) {
            state[node] = ChainState::Good;
        }
    }
    Ok(())
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum ChainState {
    Unseen,
    OnPath,
    Good,
}

fn accept_graph(
    params: &[Value],
    n_param: usize,
    edges: usize,
    directed: bool,
    connected: bool,
) -> Result<(), &'static str> {
    let nodes = int_of(params, n_param)?;
    let count = to_usize(nodes);
    let list = pair_list(params, edges)?;
    // A connected graph of n nodes has at least n - 1 edges. Test that first, so no state is
    // ever sized by a node count the edge list cannot back (the count is unvalidated input).
    if connected && count > 1 && list.len() + 1 < count {
        return Err("the graph is not connected");
    }
    let mut seen = HashSet::new();
    let mut ends = Vec::with_capacity(list.len());
    for (from, to) in &list {
        let a = index_in(*from, count).ok_or("an edge end is not a node")?;
        let b = index_in(*to, count).ok_or("an edge end is not a node")?;
        if a == b {
            return Err("an edge joins a node to itself");
        }
        let key = if directed {
            (a, b)
        } else {
            (a.min(b), a.max(b))
        };
        if !seen.insert(key) {
            return Err("an edge is repeated");
        }
        ends.push((a, b));
    }
    if directed && has_cycle(&ends) {
        return Err("the edges contain a cycle");
    }
    // Here a connected graph has `count <= edges + 1`, so the union-find below is bounded.
    if connected && count > 0 && component_count(count, &ends) != 1 {
        return Err("the graph is not connected");
    }
    Ok(())
}

/// Cycle test sized by the edge ends only. A node with no edge cannot be on a cycle.
fn has_cycle(edges: &[(usize, usize)]) -> bool {
    let mut slot_of: HashMap<usize, usize> = HashMap::new();
    let mut slot = |node: usize| {
        let next = slot_of.len();
        *slot_of.entry(node).or_insert(next)
    };
    let slots: Vec<(usize, usize)> = edges.iter().map(|(a, b)| (slot(*a), slot(*b))).collect();
    let count = slot_of.len();
    let mut indegree = vec![0_usize; count];
    let mut out: Vec<Vec<usize>> = vec![Vec::new(); count];
    for (from, to) in &slots {
        indegree[*to] += 1;
        out[*from].push(*to);
    }
    let mut ready: Vec<usize> = (0..count).filter(|node| indegree[*node] == 0).collect();
    let mut done = 0;
    while let Some(node) = ready.pop() {
        done += 1;
        for next in &out[node] {
            indegree[*next] -= 1;
            if indegree[*next] == 0 {
                ready.push(*next);
            }
        }
    }
    done != count
}

fn find(root: &mut [usize], mut node: usize) -> usize {
    while root[node] != node {
        root[node] = root[root[node]];
        node = root[node];
    }
    node
}

fn component_count(count: usize, edges: &[(usize, usize)]) -> usize {
    let mut root: Vec<usize> = (0..count).collect();
    for (a, b) in edges {
        let ra = find(&mut root, *a);
        let rb = find(&mut root, *b);
        if ra != rb {
            root[ra] = rb;
        }
    }
    (0..count)
        .filter(|node| find(&mut root, *node) == *node)
        .count()
}

fn accept_weighted(
    params: &[Value],
    n_param: usize,
    edges: usize,
    costs: usize,
    self_loops: bool,
    parallel: bool,
) -> Result<(), &'static str> {
    let count = to_usize(int_of(params, n_param)?);
    let list = pair_list(params, edges)?;
    let weights = int_list(params, costs)?;
    if weights.len() != list.len() {
        return Err("there is not one cost per edge");
    }
    if weights.iter().any(|cost| *cost < 1) {
        return Err("a cost is below 1");
    }
    let mut seen = HashSet::new();
    for (from, to) in &list {
        let a = index_in(*from, count).ok_or("an edge end is not a node")?;
        let b = index_in(*to, count).ok_or("an edge end is not a node")?;
        if a == b && !self_loops {
            return Err("an edge joins a node to itself");
        }
        if !parallel && !seen.insert((a, b)) {
            return Err("an edge is repeated");
        }
    }
    Ok(())
}

fn accept_rotated(params: &[Value], list: usize) -> Result<(), &'static str> {
    let items = int_list(params, list)?;
    let count = items.len();
    if count < 2 {
        return Ok(());
    }
    let mut distinct = HashSet::new();
    if !items.iter().all(|item| distinct.insert(*item)) {
        return Err("the list has a repeated number");
    }
    let drops = (0..count)
        .filter(|index| items[*index] > items[(*index + 1) % count])
        .count();
    if drops == 1 {
        Ok(())
    } else {
        Err("the list is not a rotated sorted list")
    }
}

fn accept_intervals(params: &[Value], rows: usize) -> Result<(), &'static str> {
    let list = pair_list(params, rows)?;
    if list.iter().any(|(start, end)| start > end) {
        return Err("an interval ends before it starts");
    }
    Ok(())
}

/// The named parameters of a linked-list shape.
pub(crate) struct LinkedSpec {
    pub(crate) next: usize,
    pub(crate) values: Option<usize>,
    pub(crate) head_param: Option<usize>,
    pub(crate) end: LinkEnd,
    pub(crate) stray_cells: bool,
    pub(crate) second_head_param: Option<usize>,
}

/// Follows links from `start`. Returns the cells in order and whether the walk ended at `-1`.
pub(crate) fn walk(links: &[i64], start: usize) -> (Vec<usize>, bool) {
    let mut seen = vec![false; links.len()];
    let mut order = Vec::new();
    let mut here = start;
    loop {
        if seen[here] {
            return (order, false);
        }
        seen[here] = true;
        order.push(here);
        match index_in(links[here], links.len()) {
            Some(next) => here = next,
            None => return (order, true),
        }
    }
}

fn accept_linked(params: &[Value], spec: &LinkedSpec) -> Result<(), &'static str> {
    let links = int_list(params, spec.next)?;
    let count = links.len();
    if let Some(values) = spec.values {
        if int_list(params, values)?.len() != count {
            return Err("the value list and the link list differ in length");
        }
    }
    if links
        .iter()
        .any(|link| *link != -1 && index_in(*link, count).is_none())
    {
        return Err("a link is out of range");
    }
    let mut heads = Vec::new();
    for which in [spec.head_param, spec.second_head_param]
        .into_iter()
        .flatten()
    {
        let head = index_in(int_of(params, which)?, count).ok_or("a head is not a cell")?;
        heads.push(head);
    }
    if spec.head_param.is_none() {
        if count == 0 {
            return Ok(());
        }
        heads.insert(0, 0);
    }
    let mut covered = vec![false; count];
    for (position, head) in heads.iter().enumerate() {
        let (order, ended) = walk(&links, *head);
        if position == 0 {
            match spec.end {
                LinkEnd::Terminates if !ended => return Err("the walk does not end"),
                LinkEnd::OneCycle if ended => return Err("the walk does not loop"),
                _ => {}
            }
        } else if !ended {
            return Err("a second walk loops");
        }
        for cell in order {
            covered[cell] = true;
        }
    }
    if !spec.stray_cells && covered.contains(&false) {
        return Err("a cell is on no walk");
    }
    Ok(())
}

fn accept_mountain(params: &[Value], list: usize, top_at_ends: bool) -> Result<(), &'static str> {
    let items = int_list(params, list)?;
    let count = items.len();
    if count == 0 {
        return Ok(());
    }
    let top = (0..count)
        .max_by_key(|index| (items[*index], count - *index))
        .unwrap_or(0);
    if (1..=top).any(|index| items[index - 1] >= items[index]) {
        return Err("the list does not rise strictly to its top");
    }
    if (top + 1..count).any(|index| items[index - 1] <= items[index]) {
        return Err("the list does not fall strictly after its top");
    }
    if !top_at_ends && (top == 0 || top + 1 == count) {
        return Err("the top is at an end");
    }
    Ok(())
}

fn accept_ordered_rows(params: &[Value], rows: usize, key: usize) -> Result<(), &'static str> {
    let table = param(params, rows)?.as_array().ok_or("expected a matrix")?;
    let mut previous: Option<i64> = None;
    for row in table {
        let cell = row
            .as_array()
            .and_then(|cells| cells.get(key))
            .and_then(Value::as_i64)
            .ok_or("a row has no key column")?;
        if previous.is_some_and(|before| cell < before) {
            return Err("the key column decreases");
        }
        previous = Some(cell);
    }
    Ok(())
}

fn accept_count_within(params: &[Value], list: usize, count: usize) -> Result<(), &'static str> {
    let length = int_list(params, list)?.len();
    let wanted = int_of(params, count)?;
    // Compared without subtracting: `wanted` is unvalidated and can be `i64::MIN`.
    if wanted >= 1 && usize::try_from(wanted).is_ok_and(|wanted| wanted <= length) {
        Ok(())
    } else {
        Err("the count is not between 1 and the list length")
    }
}

fn accept_segments(params: &[Value], lengths: usize, flat: usize) -> Result<(), &'static str> {
    let parts = int_list(params, lengths)?;
    let total: i128 = parts.iter().map(|part| i128::from(*part)).sum();
    if i128::try_from(int_list(params, flat)?.len()).ok() == Some(total) {
        Ok(())
    } else {
        Err("the flat list is not as long as the segment lengths add up to")
    }
}

// ---------------------------------------------------------------------------
// Builder helpers shared by every shape family.
// ---------------------------------------------------------------------------

/// Picks a size in `lo..=hi`: mostly small (under `cap`), sometimes an edge
/// length, and now and then the largest the schema allows.
pub(crate) fn pick_size(
    rng: &mut SplitMix64,
    lo: usize,
    hi: usize,
    cap: usize,
    config: &GeneratorConfig,
) -> usize {
    if hi > lo && rng.gen_bool(8) {
        return hi;
    }
    pick_length(rng, lo, hi, cap, config).clamp(lo, hi)
}

/// Fisher-Yates shuffle driven by the pack's generator.
pub(crate) fn shuffle<T>(rng: &mut SplitMix64, items: &mut [T]) {
    for position in (1..items.len()).rev() {
        let other = index_below(rng, position + 1);
        items.swap(position, other);
    }
}

/// Builds the whole tuple from the parameters a shape names. Every other
/// parameter is drawn from its plain schema, in order, from the same generator.
pub(crate) fn assemble(
    items: &[Schema],
    named: Vec<(usize, Value)>,
    rng: &mut SplitMix64,
    cap: usize,
    config: &GeneratorConfig,
) -> Value {
    let mut slots: Vec<Option<Value>> = vec![None; items.len()];
    for (index, value) in named {
        if let Some(slot) = slots.get_mut(index) {
            *slot = Some(value);
        }
    }
    Value::Array(
        items
            .iter()
            .zip(slots)
            .map(|(schema, slot)| slot.unwrap_or_else(|| generate_value(schema, rng, cap, config)))
            .collect(),
    )
}

/// The fixed generator used to fill unnamed parameters of the small edge inputs.
pub(crate) fn edge_rng() -> SplitMix64 {
    SplitMix64::new(0x5eed_5eed)
}

impl Shape {
    /// Builds one random valid input, or `None` when the shape has no builder.
    pub(crate) fn build(
        &self,
        base: &Schema,
        rng: &mut SplitMix64,
        cap: usize,
        config: &GeneratorConfig,
    ) -> Option<Value> {
        let Schema::Tuple { items } = base else {
            return None;
        };
        tree::build(self, items, rng, cap, config)
            .or_else(|| graph::build(self, items, rng, cap, config))
            .or_else(|| linked::build(self, items, rng, cap, config))
            .or_else(|| sequence::build(self, items, rng, cap, config))
    }

    /// The fixed small and extreme inputs, smallest first (CQO-56).
    pub(crate) fn edge_inputs(&self, base: &Schema) -> Vec<Value> {
        let Schema::Tuple { items } = base else {
            return Vec::new();
        };
        let mut found = Vec::new();
        found.extend(tree::edge_inputs(self, items));
        found.extend(graph::edge_inputs(self, items));
        found.extend(linked::edge_inputs(self, items));
        found.extend(sequence::edge_inputs(self, items));
        found
    }
}

// ---------------------------------------------------------------------------
// Definition check: can this shape fit inside this base schema?
// ---------------------------------------------------------------------------

/// An integer-array parameter's schema fields.
#[derive(Clone, Copy)]
pub(crate) struct ArrayDef {
    pub(crate) min_len: usize,
    pub(crate) max_len: usize,
    pub(crate) min: i64,
    pub(crate) max: i64,
    pub(crate) sorted: bool,
    pub(crate) unique: bool,
}

/// How many values `min..=max` holds.
pub(crate) fn value_width(min: i64, max: i64) -> usize {
    usize::try_from(i128::from(max) - i128::from(min) + 1).unwrap_or(usize::MAX)
}

impl ArrayDef {
    /// The longest list the flags allow: a unique list cannot be longer than its value range.
    pub(crate) fn feasible_max_len(self) -> usize {
        if self.unique {
            self.max_len.min(value_width(self.min, self.max))
        } else {
            self.max_len
        }
    }
}

/// `count` distinct values from `min..=max`, in draw order.
pub(crate) fn draw_distinct(rng: &mut SplitMix64, count: usize, min: i64, max: i64) -> Vec<i64> {
    if value_width(min, max) <= 4096 {
        let mut pool: Vec<i64> = (min..=max).collect();
        shuffle(rng, &mut pool);
        pool.truncate(count);
        return pool;
    }
    let mut seen = HashSet::new();
    let mut found = Vec::with_capacity(count);
    while found.len() < count {
        let value = rng.gen_range(min, max);
        if seen.insert(value) {
            found.push(value);
        }
    }
    found
}

/// Exactly `length` values for a list, honouring its `sorted` and `unique` flags.
///
/// Returns `None` when a unique list cannot hold `length` values.
pub(crate) fn payload(
    rng: &mut SplitMix64,
    def: ArrayDef,
    length: usize,
    config: &GeneratorConfig,
) -> Option<Vec<i64>> {
    let mut values = if def.unique {
        if length > value_width(def.min, def.max) {
            return None;
        }
        draw_distinct(rng, length, def.min, def.max)
    } else {
        (0..length)
            .map(|_| int_value(rng, def.min, def.max, config))
            .collect()
    };
    if def.sorted {
        values.sort_unstable();
    }
    Some(values)
}

/// The plain counting values `0, 1, 2, ...` of a small edge input, kept inside the
/// range and honouring the flags. `None` when a unique list cannot hold `length` values.
pub(crate) fn edge_payload(def: ArrayDef, length: usize) -> Option<Vec<i64>> {
    if !def.unique {
        return Some(
            (0..length)
                .map(|step| to_i64(step).clamp(def.min, def.max))
                .collect(),
        );
    }
    if length > value_width(def.min, def.max) {
        return None;
    }
    let start = 0_i64.clamp(def.min, def.max - to_i64(length.saturating_sub(1)));
    Some((0..length).map(|step| start + to_i64(step)).collect())
}

/// A matrix parameter's schema fields.
#[derive(Clone, Copy)]
pub(crate) struct MatrixDef {
    pub(crate) min_rows: usize,
    pub(crate) max_rows: usize,
    pub(crate) min_cols: usize,
    pub(crate) max_cols: usize,
    pub(crate) min: i64,
    pub(crate) max: i64,
}

fn bad(message: impl Into<String>) -> SchemaError {
    SchemaError::new_shape(message)
}

/// A shape names a parameter that is missing or has the wrong type.
fn bad_reference(message: impl Into<String>) -> SchemaError {
    SchemaError::new_shape_reference(message)
}

pub(crate) fn array_def(items: &[Schema], index: usize) -> Result<ArrayDef, SchemaError> {
    match items.get(index) {
        Some(Schema::IntArray {
            min_len,
            max_len,
            min,
            max,
            sorted,
            unique,
        }) => Ok(ArrayDef {
            min_len: *min_len,
            max_len: *max_len,
            min: *min,
            max: *max,
            sorted: *sorted,
            unique: *unique,
        }),
        Some(_) => Err(bad_reference(format!(
            "shape parameter {index} must be an integer array"
        ))),
        None => Err(bad_reference(format!(
            "shape parameter {index} does not exist"
        ))),
    }
}

pub(crate) fn int_def(items: &[Schema], index: usize) -> Result<(i64, i64), SchemaError> {
    match items.get(index) {
        Some(Schema::Int { min, max }) => Ok((*min, *max)),
        Some(_) => Err(bad_reference(format!(
            "shape parameter {index} must be an integer"
        ))),
        None => Err(bad_reference(format!(
            "shape parameter {index} does not exist"
        ))),
    }
}

pub(crate) fn matrix_def(items: &[Schema], index: usize) -> Result<MatrixDef, SchemaError> {
    match items.get(index) {
        Some(Schema::Matrix {
            min_rows,
            max_rows,
            min_cols,
            max_cols,
            min,
            max,
        }) => Ok(MatrixDef {
            min_rows: *min_rows,
            max_rows: *max_rows,
            min_cols: *min_cols,
            max_cols: *max_cols,
            min: *min,
            max: *max,
        }),
        Some(_) => Err(bad_reference(format!(
            "shape parameter {index} must be a matrix"
        ))),
        None => Err(bad_reference(format!(
            "shape parameter {index} does not exist"
        ))),
    }
}

fn two_columns(matrix: MatrixDef, label: &str) -> Result<(), SchemaError> {
    if matrix.min_cols == 2 && matrix.max_cols == 2 {
        Ok(())
    } else {
        Err(bad(format!("{label} must have exactly two columns")))
    }
}

fn distinct(indexes: &[usize]) -> Result<(), SchemaError> {
    let unique: HashSet<&usize> = indexes.iter().collect();
    if unique.len() == indexes.len() {
        Ok(())
    } else {
        Err(bad("a shape names the same parameter twice"))
    }
}

fn plain(array: ArrayDef, label: &str) -> Result<(), SchemaError> {
    if array.sorted || array.unique {
        Err(bad(format!("{label} must not be sorted or unique")))
    } else {
        Ok(())
    }
}

fn reaches(range: (i64, i64), low: i64, high: i64, label: &str) -> Result<(), SchemaError> {
    if range.0 <= low && range.1 >= high {
        Ok(())
    } else {
        Err(bad(format!(
            "{label} cannot reach {low} to {high} inside its range"
        )))
    }
}

/// The largest edge count a graph on `n` nodes may have under these rules.
pub(crate) fn edge_capacity(
    n: usize,
    directed_pairs: bool,
    self_loops: bool,
    parallel: bool,
) -> usize {
    if parallel {
        return if n == 0 || (n == 1 && !self_loops) {
            0
        } else {
            usize::MAX
        };
    }
    // Work in u128 so a huge node count cannot overflow, then clamp to what usize holds.
    let nodes = u128::try_from(n).unwrap_or(u128::MAX);
    let below = nodes.saturating_sub(1);
    let base = if directed_pairs {
        nodes.saturating_mul(below)
    } else {
        nodes.saturating_mul(below) / 2
    };
    let total = base.saturating_add(if self_loops { nodes } else { 0 });
    usize::try_from(total).unwrap_or(usize::MAX)
}

/// Node counts a graph shape can use: the schema allows the count, the edge
/// rows can reach the minimum and the edge capacity allows it.
pub(crate) fn graph_node_counts(
    n_range: (i64, i64),
    edges: MatrixDef,
    connected: bool,
    capacity: &dyn Fn(usize) -> usize,
) -> Vec<usize> {
    let low = to_usize(n_range.0);
    let high = to_usize(n_range.1);
    (low..=high.min(low + 4096))
        .filter(|count| {
            let needed = if connected {
                count.saturating_sub(1)
            } else {
                0
            };
            let floor = edges.min_rows.max(needed);
            floor <= edges.max_rows && floor <= capacity(*count)
        })
        .collect()
}

/// The fewest distinct values a mountain of `length` needs, or `None` when the
/// length cannot form a mountain under the rule.
pub(crate) fn mountain_width_needed(length: usize, top_at_ends: bool) -> Option<usize> {
    match length {
        0 => Some(0),
        1 | 2 if !top_at_ends => None,
        _ => Some((length - 1).div_ceil(2) + 1),
    }
}

/// Lengths a mountain can have inside the list's schema.
pub(crate) fn mountain_lengths(list: ArrayDef, top_at_ends: bool) -> Vec<usize> {
    let width = usize::try_from(i128::from(list.max) - i128::from(list.min) + 1).unwrap_or(0);
    (list.min_len..=list.max_len)
        .filter(|length| !list.unique || *length <= width)
        .filter(|length| {
            mountain_width_needed(*length, top_at_ends).is_some_and(|need| need <= width)
        })
        .collect()
}

impl Shape {
    /// Checks that this shape names real parameters of the right types and fits
    /// inside the base schema's ranges.
    ///
    /// # Errors
    ///
    /// Returns a [`SchemaError`] naming the part that does not fit.
    // Keep this allowance narrow: the match exhaustively covers every shape kind.
    #[allow(clippy::too_many_lines)]
    pub fn check_definition(&self, base: &Schema) -> Result<(), SchemaError> {
        let Schema::Tuple { items } = base else {
            return Err(bad("a shape needs a tuple base schema"));
        };
        match self {
            Self::BinaryTree {
                vals,
                left,
                right,
                min_nodes,
                node_params,
            } => {
                let mut named = vec![*vals, *left, *right];
                named.extend(node_params);
                distinct(&named)?;
                let value_list = array_def(items, *vals)?;
                let left_list = array_def(items, *left)?;
                let right_list = array_def(items, *right)?;
                plain(value_list, "the value list")?;
                plain(left_list, "the left list")?;
                plain(right_list, "the right list")?;
                if value_list.min_len != left_list.min_len
                    || value_list.min_len != right_list.min_len
                    || value_list.max_len != left_list.max_len
                    || value_list.max_len != right_list.max_len
                {
                    return Err(bad("the three tree lists need the same length range"));
                }
                let last = to_i64(value_list.max_len) - 1;
                reaches((left_list.min, left_list.max), -1, last, "the left list")?;
                reaches((right_list.min, right_list.max), -1, last, "the right list")?;
                let floor = min_nodes
                    .unwrap_or(value_list.min_len)
                    .max(value_list.min_len);
                if floor > value_list.max_len {
                    return Err(bad("min_nodes is above the longest allowed list"));
                }
                if !node_params.is_empty() && floor < 1 {
                    return Err(bad("a node parameter needs min_nodes of at least 1"));
                }
                for index in node_params {
                    reaches(int_def(items, *index)?, 0, last.max(0), "a node parameter")?;
                }
                Ok(())
            }
            Self::RootedTree { parent } => {
                let list = array_def(items, *parent)?;
                plain(list, "the parent list")?;
                reaches(
                    (list.min, list.max),
                    -1,
                    to_i64(list.max_len) - 1,
                    "the parent list",
                )
            }
            Self::SimpleGraph {
                n,
                edges,
                connected,
            }
            | Self::Dag {
                n,
                edges,
                connected,
            } => {
                distinct(&[*n, *edges])?;
                let range = int_def(items, *n)?;
                let matrix = matrix_def(items, *edges)?;
                two_columns(matrix, "the edge list")?;
                if range.0 < 0 {
                    return Err(bad("the node count must not be negative"));
                }
                reaches(
                    (matrix.min, matrix.max),
                    0,
                    range.1.saturating_sub(1).max(0),
                    "the edge list",
                )?;
                let capacity = |count: usize| edge_capacity(count, false, false, false);
                if graph_node_counts(range, matrix, *connected, &capacity).is_empty() {
                    return Err(bad("no node count fits the edge rows"));
                }
                Ok(())
            }
            Self::WeightedEdges {
                n,
                edges,
                costs,
                self_loops,
                parallel,
            } => {
                distinct(&[*n, *edges, *costs])?;
                let range = int_def(items, *n)?;
                let matrix = matrix_def(items, *edges)?;
                two_columns(matrix, "the edge list")?;
                let cost_list = array_def(items, *costs)?;
                plain(cost_list, "the cost list")?;
                if cost_list.min_len != matrix.min_rows || cost_list.max_len != matrix.max_rows {
                    return Err(bad(
                        "the cost list needs the same length range as the edge rows",
                    ));
                }
                if cost_list.max < 1 {
                    return Err(bad("the cost range has no value of at least 1"));
                }
                if range.0 < 0 {
                    return Err(bad("the node count must not be negative"));
                }
                reaches(
                    (matrix.min, matrix.max),
                    0,
                    range.1.saturating_sub(1).max(0),
                    "the edge list",
                )?;
                let capacity = |count: usize| edge_capacity(count, true, *self_loops, *parallel);
                if graph_node_counts(range, matrix, false, &capacity).is_empty() {
                    return Err(bad("no node count fits the edge rows"));
                }
                Ok(())
            }
            Self::RotatedSorted { list, target } => {
                let mut named = vec![*list];
                named.extend(target);
                distinct(&named)?;
                let def = array_def(items, *list)?;
                if def.sorted {
                    return Err(bad("a rotated list cannot be declared sorted"));
                }
                let width = usize::try_from(i128::from(def.max) - i128::from(def.min) + 1)
                    .unwrap_or(usize::MAX);
                if width < def.min_len {
                    return Err(bad("the value range cannot hold the shortest list"));
                }
                if let Some(index) = target {
                    int_def(items, *index)?;
                }
                Ok(())
            }
            Self::Intervals { rows } => {
                let matrix = matrix_def(items, *rows)?;
                two_columns(matrix, "the interval rows")
            }
            Self::LinkedList {
                next,
                values,
                head,
                head_param,
                end,
                second_head_param,
                ..
            } => {
                let mut named = vec![*next];
                named.extend(values);
                named.extend(head_param);
                named.extend(second_head_param);
                distinct(&named)?;
                if *head != 0 {
                    return Err(bad("only a fixed head of 0 is supported"));
                }
                let links = array_def(items, *next)?;
                plain(links, "the link list")?;
                reaches(
                    (links.min, links.max),
                    -1,
                    to_i64(links.max_len) - 1,
                    "the link list",
                )?;
                if let Some(index) = values {
                    let list = array_def(items, *index)?;
                    if list.min_len != links.min_len || list.max_len != links.max_len {
                        return Err(bad(
                            "the value list needs the same length range as the link list",
                        ));
                    }
                }
                for index in head_param.iter().chain(second_head_param) {
                    reaches(
                        int_def(items, *index)?,
                        0,
                        to_i64(links.max_len) - 1,
                        "a head parameter",
                    )?;
                    if links.min_len < 1 {
                        return Err(bad("a head parameter needs at least one cell"));
                    }
                }
                if second_head_param.is_some() && *end != LinkEnd::Terminates {
                    return Err(bad("a second head needs end = terminates"));
                }
                if *end == LinkEnd::OneCycle && links.max_len < 1 {
                    return Err(bad("a looping walk needs at least one cell"));
                }
                if *end == LinkEnd::OneCycle && links.min_len < 1 {
                    return Err(bad("a list that always loops needs at least one cell"));
                }
                Ok(())
            }
            Self::Mountain { list, top_at_ends } => {
                let def = array_def(items, *list)?;
                if def.sorted {
                    return Err(bad("a mountain list cannot be declared sorted"));
                }
                if mountain_lengths(def, *top_at_ends).is_empty() {
                    return Err(bad(
                        "the value range cannot fit any allowed mountain length",
                    ));
                }
                Ok(())
            }
            Self::OrderedRows { rows, key_column } => {
                let matrix = matrix_def(items, *rows)?;
                if matrix.min_cols <= *key_column {
                    return Err(bad("the key column is outside the row width"));
                }
                Ok(())
            }
            Self::CountWithin { list, count } => {
                distinct(&[*list, *count])?;
                let def = array_def(items, *list)?;
                let range = int_def(items, *count)?;
                if def.min_len < 1 {
                    return Err(bad("the list needs at least one item for a count"));
                }
                let longest = def.feasible_max_len();
                if def.min_len > longest {
                    return Err(bad("the value range cannot hold the shortest list"));
                }
                if range.0 > to_i64(longest) || range.1 < 1 {
                    return Err(bad(
                        "the count range excludes every value from 1 to the list length",
                    ));
                }
                Ok(())
            }
            Self::Segments { lengths, flat } => {
                distinct(&[*lengths, *flat])?;
                let parts = array_def(items, *lengths)?;
                let cells = array_def(items, *flat)?;
                plain(parts, "the segment-length list")?;
                if parts.min < 0 {
                    return Err(bad("a segment length must not be negative"));
                }
                let longest = to_i64(cells.feasible_max_len());
                let feasible = to_i64(cells.min_len) <= longest
                    && (parts.min_len..=parts.max_len).any(|count| {
                        let low = to_i64(count).saturating_mul(parts.min);
                        let high = to_i64(count).saturating_mul(parts.max);
                        low <= longest && high >= to_i64(cells.min_len)
                    });
                if !feasible {
                    return Err(bad("no segment count fits the flat list's length range"));
                }
                Ok(())
            }
        }
    }
}

#[cfg(test)]
mod builder_checks;
#[cfg(test)]
mod flag_checks;
#[cfg(test)]
mod linked_checks;
#[cfg(test)]
mod reduce_checks;
#[cfg(test)]
mod sequence_checks;
#[cfg(test)]
mod tests;
