# The Chain Tolls

## Task
Write `toll_ways(edges, weights, n)`. There are `n` towns, numbered `0` to `n - 1`, joined by roads. Each road has a toll. Find the cheapest total toll for a trip from town `0` to town `n - 1`. A route is a sequence of roads that takes you from town `0` to town `n - 1`. Return how many different routes cost exactly that cheapest total.

## Input
- `edges` (list of pairs of integers): each pair `[a, b]` is a road between town `a` and town `b`. A road can be used in both directions.
- `weights` (list of integers): `weights[k]` is the toll of road `edges[k]`.
- `n` (integer): the number of towns.

## Output
Return the number of different routes whose total toll is the cheapest possible.
- Return `0` if town `n - 1` cannot be reached from town `0`.
- Return `1` if `n` is `1`, because town `0` is already the destination (the route is empty).
- Return `0` if `n` is `0`.

## Notes
- Every toll is at least `1`.
- `weights` always has exactly one toll for each road in `edges`.
- Every town number in `edges` is between `0` and `n - 1`.
- A road never joins a town to itself.
- Two roads can join the same two towns. They are different roads, each with its own toll. Routes that use different roads count as different routes.

## Examples
- `toll_ways([[0, 1], [1, 2], [0, 2]], [5, 7, 12], 3)` returns `2`. The road `0-2` costs `12`. The trip `0-1-2` costs `5 + 7 = 12`. Both are cheapest, so there are `2` routes.
- `toll_ways([[0, 1], [0, 2], [1, 3], [2, 3]], [5, 5, 5, 5], 4)` returns `2`. The trips `0-1-3` and `0-2-3` both cost `10`.
- `toll_ways([[0, 1], [0, 2]], [5, 5], 4)` returns `0`. No road reaches town `3`.

## Constraints
- `0 <= n <= 8`
- `0 <= len(edges) <= 24`
- `len(weights) = len(edges)`
- `0 <= a, b <= n - 1` for each road `[a, b]`, and `a != b`
- `1 <= weights[k] <= 100000`
