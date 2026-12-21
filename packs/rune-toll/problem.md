# The Rune Toll

## Task
You are given a list of connections between points. Each connection `edges[k]` is a pair `[a, b]`, which joins point `a` and point `b`. Each connection has a price. The price of the connection `edges[k]` is `weights[k]`, the number in the same position of the second list.

Write `toll_sum(edges, weights, n)`. Return the total of the prices of all the connections that have a price.

## Input
- `edges` (list of lists of two integers): the connections. Each `[a, b]` has two numbers from `0` to `8`. It may be empty. At most `24` connections.
- `weights` (list of integers): the prices. It may be empty. At most `24` values, each from `0` to `100000`.
- `n` (integer): the number of points, `0 <= n <= 8`.

## Output
An integer: the sum of the prices of the connections that have a price. It is `0` when there are no connections or no prices.

## Notes
- A connection has a price only if `weights` has a number in the same position. If `weights` is shorter than `edges`, the last connections have no price and add nothing.
- A price has a connection only if `edges` has a pair in the same position. If `weights` is longer than `edges`, the extra prices are not used.
- The numbers inside a connection, and `n`, do not change the answer. Only the positions matter.

## Examples
- `toll_sum([[0, 1], [1, 2]], [5, 7], 3)` returns `12` — the two connections cost `5` and `7`, and `5 + 7 = 12`.
- `toll_sum([], [], 3)` returns `0` — there are no connections, so there is nothing to add.
- `toll_sum([[0, 1]], [5, 9, 9], 2)` returns `5` — there is one connection, so only the first price counts. The two extra `9`s have no connection.

## Constraints
- `0 <= len(edges) <= 24` and `0 <= len(weights) <= 24`
- every connection has exactly two numbers, each from `0` to `8`
- `0 <= weights[k] <= 100000`
- `0 <= n <= 8`
