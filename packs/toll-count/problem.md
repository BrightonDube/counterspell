# The Toll Count

## Task
A graph has edges, and each edge has a price. You are given a list of edges, a list of prices, and a cap `t`. The price of the edge at position `k` of `edges` is the number at position `k` of `weights`.

Write `toll_count(edges, weights, t)`. Return how many edges have a price that is less than or equal to `t`.

## Input
- `edges` (list of pairs of integers): each item `[a, b]` is an edge between node `a` and node `b`. `0 <= a <= 8` and `0 <= b <= 8`. It may be empty. At most `24` items.
- `weights` (list of integers): the prices. Each is from `0` to `100000`. It may be empty. At most `24` items.
- `t` (integer): the cap. `0 <= t <= 100000`.

## Output
An integer: the number of edges whose price is at most `t`.

## Notes
- The cap is inclusive. A price equal to `t` counts.
- The two lists are matched by position. The nodes `a` and `b` never change the answer.
- The lists may have different lengths. An edge with no price in the same position is not counted. A price with no edge in the same position is not counted.

## Examples
- `toll_count([[0, 1], [1, 2], [2, 3]], [5, 15, 25], 10)` returns `1` — the three edges cost `5`, `15` and `25`. Only `5` is at most `10`.
- `toll_count([[0, 1]], [10], 10)` returns `1` — the price `10` is equal to the cap, so it counts.
- `toll_count([], [], 10)` returns `0` — there are no edges to count.

## Constraints
- `0 <= len(edges) <= 24`
- Each item of `edges` is a pair `[a, b]` with `0 <= a <= 8` and `0 <= b <= 8`.
- `0 <= len(weights) <= 24`, and each price is from `0` to `100000`.
- `0 <= t <= 100000`
