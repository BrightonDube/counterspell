# The Twin Walls

## Task
A graph has nodes numbered `0` to `n - 1`. An edge joins two nodes. You want to put every node into one of two groups so that no edge joins two nodes of the same group.

Write `twin_walls(edges, n)`. Return `1` if the nodes can be put into two groups this way. Return `0` if they cannot.

## Input
- `edges` (list of pairs of integers): each item `[a, b]` is an edge between node `a` and node `b`. `0 <= a <= 8` and `0 <= b <= 8`. It may be empty. At most `20` items.
- `n` (integer): the number of nodes. `0 <= n <= 8`.

## Output
`1` if the nodes can be split into two groups with no edge inside a group, otherwise `0`.

## Notes
- Edges work in both directions. `[0, 1]` and `[1, 0]` are the same kind of edge.
- The same edge may appear more than once. This does not change the answer.
- An edge from a node to itself, such as `[2, 2]`, joins that node to a node of its own group. So the answer is `0` when such an edge has its node in `0` to `n - 1`.
- An edge that has an end which is not in `0` to `n - 1` is ignored.
- A node with no edges can go in either group. The graph does not have to be connected. If `n` is `0`, there is nothing to split and the answer is `1`.

## Examples
- `twin_walls([[0, 1], [1, 2], [2, 0]], 3)` returns `0` — each of the three nodes is joined to the other two. Any two of them end up in the same group, and they are joined.
- `twin_walls([[0, 1], [1, 2]], 3)` returns `1` — put nodes `0` and `2` in one group and node `1` in the other. Both edges join different groups.
- `twin_walls([], 3)` returns `1` — there are no edges, so any split works.

## Constraints
- `0 <= len(edges) <= 20`
- Each item of `edges` is a pair `[a, b]` with `0 <= a <= 8` and `0 <= b <= 8`.
- `0 <= n <= 8`
