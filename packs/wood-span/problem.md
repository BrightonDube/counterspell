# The Wood Span

## Task
A network has `n` nodes, numbered `0` to `n - 1`. An edge joins two nodes and has a cost. Edges work in both directions. You want to choose some of the edges so that every node can reach every other node through the chosen edges, and the total cost of the chosen edges is as small as possible.

Write `span_toll(edges, weights, n)`. Return that smallest total cost. Return `-1` if no choice of edges can connect all the nodes.

## Input
- `edges` (list of pairs of integers): `edges[k] = [a, b]` is an edge between node `a` and node `b`. Both numbers are in `0` to `8`. There are at most `24` edges.
- `weights` (list of integers): `weights[k]` is the cost of `edges[k]`. `0 <= weights[k] <= 100000`. There are at most `24` weights.
- `n` (integer): the number of nodes. `0 <= n <= 8`.

## Output
An integer: the smallest total cost of a set of edges that connects all `n` nodes, or `-1` if the nodes cannot all be connected.

## Notes
- The same two nodes can have more than one edge, each with its own cost. Use the cheaper one if it helps.
- An edge from a node to itself, such as `[2, 2]`, connects nothing and is never useful.
- An edge that names a node number `n` or more is ignored, because that node does not exist.
- The lists `edges` and `weights` may have different lengths. Only the first `min(len(edges), len(weights))` edges count, and each uses the weight at the same position. An edge with no weight is ignored.
- A network with `0` nodes or `1` node needs no edges. The answer is `0`.
- Nodes that cannot be joined (for example, no edges at all and `n` is `3`) give `-1`.

## Examples
- `span_toll([[0, 1], [1, 2]], [5, 7], 3)` returns `12` — both edges are needed to connect the three nodes, and `5 + 7 = 12`.
- `span_toll([[0, 1], [1, 2], [0, 2]], [5, 7, 1], 3)` returns `6` — choose the edges with cost `1` and `5`. They already connect all three nodes, so the cost `7` edge is not needed.
- `span_toll([[0, 1], [2, 3]], [5, 7], 4)` returns `-1` — nodes `0` and `1` are joined, and nodes `2` and `3` are joined, but no edge links the two pairs.

## Constraints
- `0 <= len(edges) <= 24`, and every edge has exactly `2` numbers, each in `0` to `8`
- `0 <= len(weights) <= 24`, and `0 <= weights[k] <= 100000`
- `0 <= n <= 8`
