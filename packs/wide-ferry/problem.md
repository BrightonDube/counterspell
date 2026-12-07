# The Wide Ferry

## Task
A network has `n` nodes, numbered `0` to `n - 1`. A road joins two nodes and has a capacity, which is the largest load that can use it. Roads work in both directions. A truck travelling from node `0` to node `n - 1` can only carry the capacity of the weakest road on its trip, which is the road with the lowest capacity. Find the trip whose weakest road has the highest capacity.

Write `ferry_load(edges, weights, n)`. Return that highest capacity. Return `-1` if there is no trip from node `0` to node `n - 1`.

## Input
- `edges` (list of pairs of integers): `edges[k] = [a, b]` is a road between node `a` and node `b`. Both numbers are in `0` to `8`. There are at most `24` roads.
- `weights` (list of integers): `weights[k]` is the capacity of `edges[k]`. `0 <= weights[k] <= 100000`. There are at most `24` weights.
- `n` (integer): the number of nodes. `0 <= n <= 8`.

## Output
An integer: the highest capacity that a trip from node `0` to node `n - 1` can carry, which is the best weakest-road capacity over all trips. It is `-1` when no trip exists, and also when `n` is `0`. It is `0` when `n` is `1`, because the trip has no roads.

## Notes
- The weakest road decides. A trip over roads with capacities `5` and `7` carries `5`.
- The same two nodes can have more than one road, each with its own capacity. A trip may use whichever helps.
- A road from a node to itself, such as `[2, 2]`, never helps.
- A road that names a node number `n` or more is ignored, because that node does not exist.
- The lists `edges` and `weights` may have different lengths. Only the first `min(len(edges), len(weights))` roads count, and each uses the capacity at the same position. A road with no capacity is ignored.
- A capacity of `0` is a real capacity. A trip whose weakest road has capacity `0` gives the answer `0`, not `-1`.

## Examples
- `ferry_load([[0, 1], [1, 2]], [5, 7], 3)` returns `5` — the only trip uses both roads, and its weakest road has capacity `5`.
- `ferry_load([[0, 2]], [4], 3)` returns `4` — the trip uses one road with capacity `4`.
- `ferry_load([[1, 2]], [9], 3)` returns `-1` — the only road joins nodes `1` and `2`, so node `0` cannot go anywhere.

## Constraints
- `0 <= len(edges) <= 24`, and every road has exactly `2` numbers, each in `0` to `8`
- `0 <= len(weights) <= 24`, and `0 <= weights[k] <= 100000`
- `0 <= n <= 8`
