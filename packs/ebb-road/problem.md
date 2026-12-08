# The Ebb Road

## Task
A map has numbered points called nodes. An edge is a one-way road from one node to another. Each edge has a weight, which is what it costs to use it. A weight can be negative, which means you gain money when you use that edge.

Write `ebb_toll(edges, weights, n)`. Find the lowest total cost to travel from node `0` to node `n - 1`. The total cost is the sum of the weights of the edges you use. You may use the same edge more than once.

## Input
- `edges` (list of pairs of integers): `edges[k] = [a, b]` is a one-way edge from node `a` to node `b`. `0 <= a <= 8` and `0 <= b <= 8`. At most `24` items.
- `weights` (list of integers): `weights[k]` is the weight of `edges[k]`. It may be negative. `-100000 <= weights[k] <= 100000`. At most `24` items.
- `n` (integer): the number of nodes, numbered `0` to `n - 1`. `0 <= n <= 8`.

## Output
Return one integer:

- the lowest total cost, when you can get from node `0` to node `n - 1` and a lowest cost exists;
- `1000000000000000` (called the unreachable value) when you cannot get from node `0` to node `n - 1`, and also when `n` is `0`;
- `-1000000000000000` (called the endless-gain value) when there is a negative cycle that you can reach from node `0` and that can reach node `n - 1`.

A negative cycle is a loop of edges whose weights add up to less than `0`. Going round it again always lowers the total, so no lowest cost exists.

A real lowest cost is never close to either special value, so they cannot be mistaken for an answer. A lowest cost of exactly `-1` is an ordinary answer.

## Notes
- An edge with an end outside `0` to `n - 1` is ignored.
- If `edges` and `weights` have different lengths, use only the first `min(len(edges), len(weights))` pairs. An edge with no weight, or a weight with no edge, is ignored.
- An edge from a node to itself is allowed. With a negative weight it is a negative cycle.
- A loop whose weights add up to exactly `0` does not change any cost.
- A negative cycle that you cannot reach from node `0`, or that cannot reach node `n - 1`, does not matter.

## Examples
- `ebb_toll([[0, 1], [1, 2]], [5, -7], 3)` returns `-2` — go from node 0 to 1 to 2. The cost is `5 + (-7) = -2`.
- `ebb_toll([[1, 2]], [3], 3)` returns `1000000000000000` — no edge leaves node 0, so node 2 cannot be reached.
- `ebb_toll([[0, 1], [1, 1], [1, 2]], [5, -4, 3], 3)` returns `-1000000000000000` — node 1 has an edge to itself with weight `-4`. That is a negative cycle on the way to node 2, so the cost can keep falling.
- `ebb_toll([[0, 1]], [-1], 2)` returns `-1` — the only route costs `-1`. That is a real answer, so the road exists.

## Constraints
- `0 <= n <= 8`
- `0 <= len(edges) <= 24` and `0 <= len(weights) <= 24`
- Every edge is a pair `[a, b]` with `0 <= a <= 8` and `0 <= b <= 8`.
- `-100000 <= weights[k] <= 100000`
