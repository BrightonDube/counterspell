# The Sigil Bridges

## Task
A graph has nodes numbered `0` to `n - 1`. An edge joins two nodes, and you can travel along it in both directions. A bridge is an edge that, once removed, leaves its two nodes with no other way to reach each other.

Write `bridge_count(edges, n)`. Return how many edges are bridges.

## Input
- `edges` (list of pairs of integers): each item `[a, b]` is an edge between node `a` and node `b`. `0 <= a <= 8` and `0 <= b <= 8`. It may be empty. At most `20` items.
- `n` (integer): the number of nodes. `0 <= n <= 8`.

## Output
An integer: the number of edges that are bridges. It is `0` when there are no edges.

## Notes
- Each item of `edges` is its own edge, even when two items name the same two nodes.
- Two edges that join the same two nodes do not make each other bridges. Remove one and the other still joins the nodes.
- An edge from a node to itself, such as `[2, 2]`, is never a bridge.
- An edge that has an end which is not in `0` to `n - 1` is ignored.
- A node with no edges is allowed. The graph does not have to be connected.

## Examples
- `bridge_count([[0, 1], [1, 2]], 3)` returns `2` — remove `[0, 1]` and node `0` is cut off. Remove `[1, 2]` and node `2` is cut off. So both edges are bridges.
- `bridge_count([[0, 1], [1, 2], [0, 2]], 3)` returns `0` — the edges form a triangle. Remove any one edge and its two nodes can still reach each other through the other two.
- `bridge_count([[0, 1], [0, 1]], 2)` returns `0` — there are two separate edges between nodes `0` and `1`. Remove one and the other still joins them.

## Constraints
- `0 <= len(edges) <= 20`
- Each item of `edges` is a pair `[a, b]` with `0 <= a <= 8` and `0 <= b <= 8`.
- `0 <= n <= 8`
