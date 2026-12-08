# The Lone Nodes

## Task
A graph has nodes numbered `0` to `n - 1`. An edge `[a, b]` joins node `a` and node `b`. An edge touches the two nodes that it names. A lone node is a node that no edge touches.

Write `lone_count(edges, n)`. Return how many lone nodes the graph has.

## Input
- `edges` (list of pairs of integers): each item `[a, b]` is an edge between node `a` and node `b`. `0 <= a <= 8` and `0 <= b <= 8`. It may be empty. At most `20` items.
- `n` (integer): the number of nodes. `0 <= n <= 8`.

## Output
An integer from `0` to `n`: the number of nodes that no edge touches. It is `0` when `n` is `0`.

## Notes
- An edge touches both of its ends. The direction does not matter.
- An edge from a node to itself, such as `[2, 2]`, touches that node. So that node is not lone.
- If an edge has an end that is not in `0` to `n - 1`, that end is ignored. The other end still counts if it is in `0` to `n - 1`.
- The same edge may appear more than once. This does not change the answer.

## Examples
- `lone_count([[0, 1]], 3)` returns `1` — the edge touches nodes `0` and `1`. Node `2` is lone.
- `lone_count([], 2)` returns `2` — there are no edges, so both nodes are lone.
- `lone_count([[0, 0]], 2)` returns `1` — the edge from node `0` to itself touches node `0`. Node `1` is lone.

## Constraints
- `0 <= len(edges) <= 20`
- Each item of `edges` is a pair `[a, b]` with `0 <= a <= 8` and `0 <= b <= 8`.
- `0 <= n <= 8`
