# The Signal Span

## Task
A graph has nodes numbered `0` to `n - 1`. An edge joins two nodes, and you can travel along it in both directions. A signal starts at node `0`. One hop is one step along one edge.

Write `span_max(edges, n)`. For every node the signal can reach, find the fewest hops needed to get there from node `0`. Return the largest of those numbers.

## Input
- `edges` (list of pairs of integers): each item `[a, b]` is an edge between node `a` and node `b`. `0 <= a <= 8` and `0 <= b <= 8`. It may be empty. At most `20` items.
- `n` (integer): the number of nodes. `0 <= n <= 8`.

## Output
An integer: the largest number of hops, among the nodes that can be reached. It is `0` when no node other than node `0` can be reached, and when `n` is `0`.

## Notes
- Edges work in both directions. `[0, 1]` and `[1, 0]` are the same kind of edge.
- Use the fewest hops to a node, not the number of hops on some longer route.
- Nodes that cannot be reached from node `0` are not counted.
- The same edge may appear more than once, and an edge from a node to itself, such as `[2, 2]`, is allowed. Neither changes the answer.
- An edge that has an end which is not in `0` to `n - 1` is ignored.

## Examples
- `span_max([[0, 1], [1, 2]], 3)` returns `2` — node `1` is 1 hop from node `0`. Node `2` is 2 hops away (`0` to `1` to `2`). The largest is `2`.
- `span_max([[0, 1], [0, 2]], 3)` returns `1` — nodes `1` and `2` are each 1 hop from node `0`.
- `span_max([], 3)` returns `0` — there are no edges, so the signal cannot leave node `0`.

## Constraints
- `0 <= len(edges) <= 20`
- Each item of `edges` is a pair `[a, b]` with `0 <= a <= 8` and `0 <= b <= 8`.
- `0 <= n <= 8`
