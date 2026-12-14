# The Mark Cover

## Task
You are given a list of spans. A span `[a, b]` covers every whole number from `a` up to `b`, including both `a` and `b`. Different spans may cover the same number.

Write `cover_length(spans)`. Return how many different whole numbers are covered by at least one span.

## Input
- `spans` (list of pairs of integers): each item is `[a, b]`, the start and the end of one span. `0 <= a <= 100` and `0 <= b <= 100`. It may be empty. At most `20` items.

## Output
An integer: the number of different whole numbers that at least one span covers. It is `0` when there are no spans.

## Notes
- A number covered by several spans is counted once.
- Both ends count. The span `[0, 2]` covers `0`, `1` and `2`, which is `3` numbers.
- Spans can overlap, touch or sit apart. Spans that sit next to each other, such as `[0, 1]` and `[2, 3]`, cover `4` numbers together.
- The numbers in a pair are not forced to be in order. A span with `a > b` covers no number.

## Examples
- `cover_length([[0, 2]])` returns `3` — the span covers `0`, `1` and `2`.
- `cover_length([[0, 2], [1, 3]])` returns `4` — together the spans cover `0`, `1`, `2` and `3`. The numbers `1` and `2` are covered twice but counted once.
- `cover_length([[0, 0], [2, 2], [4, 4]])` returns `3` — each span covers one number, and none of them is the same.

## Constraints
- `0 <= len(spans) <= 20`
- Each item of `spans` is a pair `[a, b]` with `0 <= a <= 100` and `0 <= b <= 100`.
