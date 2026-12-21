# The Signal Reach

## Task
A graph has nodes numbered `0` to `n - 1`. An edge joins two nodes, and you can travel along it in both directions. A signal starts at node `0` and travels along edges.

Write `reach_count(edges, n)`. Return how many nodes the signal can reach, counting node `0` itself.

## Input
- `edges` (list of pairs of integers): each item `[a, b]` is an edge between node `a` and node `b`. `0 <= a <= 8` and `0 <= b <= 8`. It may be empty. At most `20` items.
- `n` (integer): the number of nodes. `0 <= n <= 8`.

## Output
An integer from `0` to `n`: the number of nodes that can be reached from node `0`, including node `0`. It is `0` when `n` is `0`.

## Notes
- Edges work in both directions. `[0, 1]` and `[1, 0]` are the same kind of edge.
- Node `0` always counts when `n` is at least `1`, even when it has no edges.
- The same edge may appear more than once, and an edge from a node to itself, such as `[2, 2]`, is allowed. Neither changes the answer.
- An edge that has an end which is not in `0` to `n - 1` is ignored.

## Examples
- `reach_count([[0, 1], [1, 2]], 3)` returns `3` — the signal goes from `0` to `1`, then from `1` to `2`. All three nodes are reached.
- `reach_count([[1, 2]], 4)` returns `1` — no edge touches node `0`, so the signal stays on node `0`.
- `reach_count([], 3)` returns `1` — there are no edges, so the signal reaches only node `0`.

## Constraints
- `0 <= len(edges) <= 20`
- Each item of `edges` is a pair `[a, b]` with `0 <= a <= 8` and `0 <= b <= 8`.
- `0 <= n <= 8`
