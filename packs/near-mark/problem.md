# The Near Mark

## Task
A network has nodes numbered from `0`. An edge joins two nodes and has a cost. Edges work in both directions. Look only at the edges that touch node `0`, which means node `0` is one of the two ends. Find the lowest cost among them.

Write `near_mark(edges, weights, n)`. Return that lowest cost. Return `-1` if no edge touches node `0`.

## Input
- `edges` (list of pairs of integers): `edges[k] = [a, b]` is an edge between node `a` and node `b`. Both numbers are in `0` to `8`. There are at most `24` edges.
- `weights` (list of integers): `weights[k]` is the cost of `edges[k]`. `0 <= weights[k] <= 100000`. There are at most `24` weights.
- `n` (integer): the number of nodes. `0 <= n <= 8`. It does not change the answer.

## Output
An integer: the lowest cost among the edges that touch node `0`. It is `-1` when no edge touches node `0`.

## Notes
- An edge touches node `0` when `a` is `0` or `b` is `0`. The edge `[1, 0]` touches node `0` just like `[0, 1]`.
- An edge from node `0` to itself, `[0, 0]`, touches node `0` and counts.
- The same two nodes can have more than one edge, each with its own cost.
- The lists `edges` and `weights` may have different lengths. Only the first `min(len(edges), len(weights))` edges count, and each uses the weight at the same position. An edge with no weight is ignored.
- A cost of `0` is a real cost, so the answer can be `0`. The answer `-1` means that no edge touches node `0`.

## Examples
- `near_mark([[0, 1], [1, 2]], [5, 7], 3)` returns `5` — only the first edge touches node `0`, and its cost is `5`.
- `near_mark([[1, 2]], [7], 3)` returns `-1` — the only edge joins nodes `1` and `2`, so no edge touches node `0`.
- `near_mark([[0, 1], [0, 1]], [9, 3], 2)` returns `3` — both edges touch node `0`. Their costs are `9` and `3`, and the lowest is `3`.

## Constraints
- `0 <= len(edges) <= 24`, and every edge has exactly `2` numbers, each in `0` to `8`
- `0 <= len(weights) <= 24`, and `0 <= weights[k] <= 100000`
- `0 <= n <= 8`
