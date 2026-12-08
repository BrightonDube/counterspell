# The Cycle Ward

## Task
A graph has nodes numbered `0` to `n - 1`. An edge joins two nodes, and you can travel along it in both directions. A cycle is a trip that starts at a node, follows edges, never uses the same edge twice, and ends back at the node where it started.

Write `cycle_check(edges, n)`. Return `1` if the graph has a cycle. Return `0` if it has none.

## Input
- `edges` (list of pairs of integers): each item `[a, b]` is an edge between node `a` and node `b`. `0 <= a <= 8` and `0 <= b <= 8`. It may be empty. At most `20` items.
- `n` (integer): the number of nodes. `0 <= n <= 8`.

## Output
`1` if the graph has a cycle, otherwise `0`.

## Notes
- Edges work in both directions. `[0, 1]` and `[1, 0]` are the same kind of edge.
- An edge from a node to itself, such as `[2, 2]`, is a cycle.
- Two separate items in `edges` that join the same two nodes are a cycle. You can go along one and come back along the other.
- An edge that has an end which is not in `0` to `n - 1` is ignored.
- A node with no edges is allowed. The graph does not have to be connected.

## Examples
- `cycle_check([[0, 1], [1, 2], [0, 2]], 3)` returns `1` — the edges form a triangle: `0` to `1` to `2` and back to `0`.
- `cycle_check([[0, 1], [1, 2]], 3)` returns `0` — the edges form a line, so there is no way back.
- `cycle_check([[0, 1], [0, 1]], 2)` returns `1` — there are two separate edges between nodes `0` and `1`. Go along one and come back along the other.

## Constraints
- `0 <= len(edges) <= 20`
- Each item of `edges` is a pair `[a, b]` with `0 <= a <= 8` and `0 <= b <= 8`.
- `0 <= n <= 8`
