# The Route Count

## Task
A network has `n` nodes, numbered `0` to `n - 1`. A link joins two nodes and can be used in both directions. Write `route_count(n, links)` and return how many nodes other than node `0` can be reached from node `0` by following links, directly or through other nodes.

## Input
- `n` (integer): the number of nodes. `0 <= n <= 15`.
- `links` (list of pairs of integers): each `[a, b]` is a link between node `a` and node `b`. Ignore a link if either endpoint is not in the network. The list may be empty. At most `24` items.

## Output
An integer: the number of nodes, not counting node `0`, that can be reached from node `0`. It is `0` when no other node can be reached.

## Notes
- A link can be used in both directions.
- Node `0` is never counted.
- A node counts when there is any path of links from node `0` to it.
- If there are no nodes, return zero. A link with an end outside `0` to `n - 1` is ignored.

## Examples
- `route_count(4, [[0, 1], [1, 2]])` returns `2`. Nodes `1` and `2` can be reached from node `0`. Node `3` has no link.
- `route_count(3, [])` returns `0`. There are no links, so nothing can be reached.
- `route_count(3, [[0, 7], [1, 0]])` returns `1`. Node `7` is outside the network, so the first link is ignored. The second link lets you reach node `1`.

## Constraints
- `0 <= n <= 15`
- `0 <= len(links) <= 24` rows of `[a, b]` with `0 <= a, b <= 15`
