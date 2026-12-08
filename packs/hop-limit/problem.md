# The Hop Limit

## Task
A network has `n` nodes, numbered `0` to `n - 1`. A link joins two nodes, and a message can cross a link in either direction. When there is at least one node, a message starts at node `0`. It may cross at most `ttl` links in total (`ttl` means "time to live"). Write `hop_limit(n, links, ttl)` and return how many nodes other than node `0` the message can reach.

## Input
- `n` (integer): the number of nodes. `0 <= n <= 15`.
- `links` (list of pairs of integers): each `[a, b]` is a link between node `a` and node `b`. Each number is from `0` to `15`. It may be empty. At most `24` links.
- `ttl` (integer): the most links the message may cross. `0 <= ttl <= 15`.

## Output
An integer: the number of nodes, not counting node `0`, that can be reached by crossing at most `ttl` links. It is `0` when no node can be reached.

## Notes
- A node counts when the shortest route from node `0` to it uses at most `ttl` links.
- A link with an end that is not in `0` to `n - 1` is ignored.
- A repeated link, or a link from a node to itself, changes nothing.
- Node `0` is never counted. If `n` is zero, return `0` because there is no starting node.

## Examples
- `hop_limit(5, [[0, 1], [1, 2], [2, 3], [3, 4]], 2)` returns `2` ΓÇö nodes `1` and `2` are 1 and 2 links from node `0`. Nodes `3` and `4` are 3 and 4 links away, which is too far.
- `hop_limit(4, [[0, 1], [0, 2], [0, 3]], 1)` returns `3` ΓÇö all three other nodes are one link from node `0`.
- `hop_limit(5, [[0, 1], [1, 2], [2, 3], [3, 4]], 0)` returns `0` ΓÇö with `ttl` of `0` the message cannot cross any link.

## Constraints
- `0 <= n <= 15`
- `0 <= len(links) <= 24`; each endpoint is an integer from `0` to `15`.
- `0 <= ttl <= 15`
