# The Ember Isles

## Task
A graph has nodes numbered `0` to `n - 1`. An edge joins two nodes, and you can travel along it in both directions. A group of nodes that can all reach each other through edges is called a connected group. A node with no edges is a connected group by itself.

Write `isle_count(edges, n)`. Return how many connected groups the graph has.

## Input
- `edges` (list of pairs of integers): each item `[a, b]` is an edge between node `a` and node `b`. `0 <= a <= 8` and `0 <= b <= 8`. It may be empty. At most `20` items.
- `n` (integer): the number of nodes. `0 <= n <= 8`.

## Output
An integer: the number of connected groups. It is `0` when `n` is `0`.

## Notes
- Every node counts, including nodes that no edge mentions. Each of them is a group of one node.
- The same edge may appear more than once. An edge may also join a node to itself. Neither changes the count.
- An edge that has an end which is not in `0` to `n - 1` is ignored.
- Edges work in both directions. `[0, 1]` and `[1, 0]` are the same kind of edge.

## Examples
- `isle_count([[0, 1], [2, 3]], 4)` returns `2` — nodes `0` and `1` are joined, and nodes `2` and `3` are joined. That makes two groups.
- `isle_count([], 3)` returns `3` — there are no edges, so each of the three nodes is a group of its own.
- `isle_count([[0, 1], [1, 2]], 3)` returns `1` — node `0` reaches node `2` through node `1`, so all three nodes are in one group.

## Constraints
- `0 <= len(edges) <= 20`
- Each item of `edges` is a pair `[a, b]` with `0 <= a <= 8` and `0 <= b <= 8`.
- `0 <= n <= 8`
