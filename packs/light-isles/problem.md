# The Light Isles

## Task
A graph has nodes numbered `0` to `n - 1`. An edge joins two nodes, and you can travel along it in both directions. Each edge has a weight. You may only use the light edges, which are the edges whose weight is at most `t`. Heavy edges are closed.

A group of nodes that can all reach each other through light edges is called a connected group. A node with no light edges is a group by itself.

Write `light_isles(edges, weights, n, t)`. Return how many connected groups there are when only light edges are used.

## Input
- `edges` (list of pairs of integers): `edges[k] = [a, b]` is an edge between node `a` and node `b`. `0 <= a <= 8` and `0 <= b <= 8`. It may be empty. At most `24` items.
- `weights` (list of integers): `weights[k]` is the weight of `edges[k]`. `0 <= weights[k] <= 100000`. At most `24` items.
- `n` (integer): the number of nodes. `0 <= n <= 8`.
- `t` (integer): the weight limit. `0 <= t <= 100000`.

## Output
An integer: the number of connected groups that the light edges make. It is `0` when `n` is `0`.

## Notes
- An edge with weight exactly `t` is light, so it is used.
- Every node counts, including nodes that no light edge touches. Each of them is a group of one node.
- An edge with an end outside `0` to `n - 1` is ignored.
- If `edges` and `weights` have different lengths, use only the first `min(len(edges), len(weights))` pairs. An edge with no weight, or a weight with no edge, is ignored.
- An edge from a node to itself does not join anything new.

## Examples
- `light_isles([[0, 1], [1, 2], [2, 3]], [5, 15, 25], 4, 10)` returns `3` — only the first edge has a weight of `10` or less. It joins nodes `0` and `1`. Nodes `2` and `3` stay alone. That makes three groups.
- `light_isles([[0, 1], [1, 2]], [5, 15], 3, 15)` returns `1` — both weights are `15` or less, so all three nodes are joined.
- `light_isles([], [], 3, 10)` returns `3` — there are no edges, so each node is a group of its own.

## Constraints
- `0 <= len(edges) <= 24` and `0 <= len(weights) <= 24`
- Each item of `edges` is a pair `[a, b]` with `0 <= a <= 8` and `0 <= b <= 8`.
- `0 <= weights[k] <= 100000`
- `0 <= n <= 8` and `0 <= t <= 100000`
