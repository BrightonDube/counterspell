# The Toll Hop

## Task
A graph has nodes numbered `0` to `n - 1`. Each edge joins two nodes, can be used in both directions, and has a price. A route is a trip along edges from node `0` to node `n - 1`. The cost of a route is the sum of the prices of the edges it uses, and each use of an edge is paid for. A route may use at most `k` edges.

Write `hop_toll(edges, weights, n, k)`. Return the lowest cost of a route that uses at most `k` edges. Return `-1` if there is no such route.

## Input
- `edges` (list of pairs of integers): each item `[a, b]` is an edge between node `a` and node `b`. `0 <= a <= 8` and `0 <= b <= 8`. It may be empty. At most `24` items.
- `weights` (list of integers): the prices. The price of the edge at position `i` of `edges` is the number at position `i` of `weights`. Each is from `0` to `100000`. It may be empty. At most `24` items.
- `n` (integer): the number of nodes. `0 <= n <= 8`.
- `k` (integer): the most edges a route may use. `0 <= k <= 8`.

## Output
An integer: the lowest cost of a route from node `0` to node `n - 1` that uses at most `k` edges, or `-1` if there is none.

## Notes
- The cheapest route can be one that uses more edges than a dearer route. A route with fewer edges is allowed, so the answer is the lowest cost over all routes of `k` edges or fewer.
- If `n` is `1`, node `0` is already node `n - 1`, so the cost is `0`, even when `k` is `0`. If `n` is `0`, there is no route.
- The lists `edges` and `weights` are matched by position and may have different lengths. An edge with no price in the same position is ignored. A price with no edge in the same position is ignored.
- An edge that has an end which is not in `0` to `n - 1` is ignored.

## Examples
- `hop_toll([[0, 1], [1, 2]], [5, 7], 3, 2)` returns `12` — the only route goes `0` to `1` to `2`. It uses 2 edges, which is allowed, and costs 5 + 7 = 12.
- `hop_toll([[0, 1], [1, 2]], [5, 7], 3, 1)` returns `-1` — no single edge joins node `0` and node `2`, and a second edge is not allowed.
- `hop_toll([[0, 1], [1, 2], [0, 2]], [1, 1, 50], 3, 1)` returns `50` — with only one edge allowed, the only route is the direct edge from `0` to `2`, which costs 50. The route through node `1` costs 2 but needs two edges.

## Constraints
- `0 <= len(edges) <= 24`
- Each item of `edges` is a pair `[a, b]` with `0 <= a <= 8` and `0 <= b <= 8`.
- `0 <= len(weights) <= 24`, and each price is from `0` to `100000`.
- `0 <= n <= 8`
- `0 <= k <= 8`
