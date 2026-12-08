# The Join Span

## Task
You are given two tables, `a` and `b`. Each row has a key and a value. Look at every pair made of one row from `a` and one row from `b`. A pair counts when both rows have the same key and the value in the row from `a` is strictly smaller than the value in the row from `b`.

Write `join_span(a, b)`. Return how many pairs count.

## Input
- `a` (list of pairs of integers): each item is `[key, value]` with `0 <= key <= 30` and `0 <= value <= 30`. It may be empty. At most `20` items.
- `b` (list of pairs of integers): the second table, with the same rules as `a`.

## Output
An integer: the number of pairs (one row of `a`, one row of `b`) with the same key and a smaller value in `a`. It is `0` when either table is empty.

## Notes
- Every row of `a` is compared with every row of `b`. One row can be part of many pairs.
- Strictly smaller means equal values do not count.
- Rows with different keys never make a pair, whatever their values are.
- Identical rows that appear more than once are counted separately.

## Examples
- `join_span([[1, 10], [1, 20]], [[1, 15], [1, 25]])` returns `3` — the pairs `10 < 15`, `10 < 25` and `20 < 25` count. The pair `20` and `15` does not, because `20` is not smaller than `15`.
- `join_span([[2, 5]], [[2, 4]])` returns `0` — the keys match, but `5` is not smaller than `4`.
- `join_span([[1, 1]], [[1, 2]])` returns `1` — the keys match and `1 < 2`.

## Constraints
- `0 <= len(a) <= 20` and `0 <= len(b) <= 20`
- Each item of `a` and of `b` is a pair `[key, value]` with `0 <= key <= 30` and `0 <= value <= 30`.
