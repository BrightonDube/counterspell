# The Ember Road

## Task
A network has `n` nodes, numbered `0` to `n - 1`. A road joins two nodes and has a cost. Roads work in both directions. Find the cheapest way to travel from node `0` to node `n - 1`. The cost of a trip is the sum of the costs of the roads you use.

Write `road_toll(edges, weights, n)`. Return the lowest total cost of a trip from node `0` to node `n - 1`. Return `-1` if there is no trip.

## Input
- `edges` (list of pairs of integers): `edges[k] = [a, b]` is a road between node `a` and node `b`. Both numbers are in `0` to `8`. There are at most `24` roads.
- `weights` (list of integers): `weights[k]` is the cost of `edges[k]`. `0 <= weights[k] <= 100000`. There are at most `24` weights.
- `n` (integer): the number of nodes. `0 <= n <= 8`.

## Output
An integer: the lowest total cost of a trip from node `0` to node `n - 1`. It is `0` when `n` is `1`, because you are already there. It is `-1` when no trip exists, and also when `n` is `0`.

## Notes
- The same two nodes can have more than one road, each with its own cost. A trip may use whichever is cheaper.
- A road from a node to itself, such as `[2, 2]`, never helps.
- A road that names a node number `n` or more is ignored, because that node does not exist.
- The lists `edges` and `weights` may have different lengths. Only the first `min(len(edges), len(weights))` roads count, and each uses the weight at the same position. A road with no weight is ignored.
- A trip may pass through a node more than once, but a cheapest trip never needs to.

## Examples
- `road_toll([[0, 1], [1, 2]], [5, 7], 3)` returns `12` — go `0` to `1` (cost `5`), then `1` to `2` (cost `7`). `5 + 7 = 12`.
- `road_toll([[0, 1], [0, 2], [1, 2]], [9, 2, 1], 3)` returns `2` — the road from `0` straight to `2` costs `2`. Going through node `1` costs `9 + 1 = 10`.
- `road_toll([[1, 2]], [3], 3)` returns `-1` — the only road joins nodes `1` and `2`, so node `0` cannot go anywhere.

## Constraints
- `0 <= len(edges) <= 24`, and every road has exactly `2` numbers, each in `0` to `8`
- `0 <= len(weights) <= 24`, and `0 <= weights[k] <= 100000`
- `0 <= n <= 8`
