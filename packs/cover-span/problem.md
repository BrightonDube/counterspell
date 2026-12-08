# The Cover Span

## Task
You are given a list of spans. A span `[a, b]` covers every whole number from `a` to `b`, including both `a` and `b`. You are also given a number `t`.

Write `span_cover(spans, t)`. Choose as few spans as you can so that every whole number from `0` to `t` is covered. Return how many spans you chose. If it is not possible, return `-1`.

## Input
- `spans` (list of pairs of integers): each item is `[a, b]`. `0 <= a <= 100` and `0 <= b <= 100`. It may be empty. At most `20` items.
- `t` (integer): the last number that must be covered. `0 <= t <= 100`.

## Output
An integer: the smallest number of spans that together cover every whole number from `0` to `t`, or `-1` if no choice of spans covers them all.

## Notes
- Both ends count. The span `[3, 5]` covers `3`, `4` and `5`.
- Spans may overlap, and a span may reach past `t`.
- Two spans leave no gap if the second starts right after the first ends. For example `[0, 2]` and `[3, 5]` cover `0` to `5` together.
- There is a gap when some whole number from `0` to `t` is in no span. Then the answer is `-1`.
- The numbers in a pair are not forced to be in order. A span with `a > b` covers nothing, so it is never useful.
- The answer is a count of spans, not the spans themselves.

## Examples
- `span_cover([[0, 2], [3, 5]], 5)` returns `2` — `[0, 2]` covers `0`, `1` and `2`. `[3, 5]` covers `3`, `4` and `5`. There is no gap, and one span is not enough.
- `span_cover([[0, 9]], 9)` returns `1` — one span covers every number from `0` to `9`.
- `span_cover([[0, 2], [4, 9]], 9)` returns `-1` — the number `3` is not covered by any span.

## Constraints
- `0 <= len(spans) <= 20`
- Each item of `spans` is a pair `[a, b]` with `0 <= a <= 100` and `0 <= b <= 100`.
- `0 <= t <= 100`
