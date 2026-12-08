# The Nest Count

## Task
You are given a list of spans. A span `[a, b]` nests another span `[c, d]` when `a < c` and `d < b`. That means the second span starts strictly after the first starts, and ends strictly before the first ends, so it sits strictly inside the first.

Write `nest_pairs(spans)`. Look at every pair of spans in the list. Return how many pairs have one span nested inside the other, in either order.

## Input
- `spans` (list of pairs of integers): each item is `[a, b]`, the start and the end of one span. `0 <= a <= 100` and `0 <= b <= 100`. It may be empty. At most `20` items.

## Output
An integer: the number of pairs of spans in which one span nests the other. It is `0` when no pair nests, including when there are fewer than two spans.

## Notes
- Both comparisons are strict. A span that shares a start or an end with another span does not nest inside it.
- A pair is counted once, even though either span might be the outer one. Two spans can only nest in one direction.
- Every pair of positions in the list is checked. Two spans with the same numbers are two separate spans, but they do not nest each other.
- Check the numbers as they are written. The rule uses only `a`, `b`, `c` and `d` as given, even when a span has `a > b`.

## Examples
- `nest_pairs([[0, 4], [1, 2]])` returns `1` — `0 < 1` and `2 < 4`, so `[1, 2]` sits inside `[0, 4]`.
- `nest_pairs([[0, 4], [1, 4]])` returns `0` — both spans end at `4`, so neither is strictly inside the other.
- `nest_pairs([[0, 9], [1, 8], [2, 7], [3, 6]])` returns `6` — each span is inside every span that starts before it, which gives `3 + 2 + 1` pairs.

## Constraints
- `0 <= len(spans) <= 20`
- Each item of `spans` is a pair `[a, b]` with `0 <= a <= 100` and `0 <= b <= 100`.
