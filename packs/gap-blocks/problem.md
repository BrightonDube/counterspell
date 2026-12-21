# The Gap Blocks

## Task
You are given a list of spans. A span `[a, b]` is the stretch of a number line from `a` to `b`, and it includes both ends. Two spans join into one block if they overlap or touch at a single point. Spans that share no point stay in different blocks.

Write `block_count(spans)`. Return how many separate blocks the spans make.

## Input
- `spans` (list of pairs of integers): each item is `[a, b]`, the start and the end of one span. `0 <= a <= 100` and `0 <= b <= 100`. It may be empty. At most `20` items.

## Output
An integer: the number of separate blocks. It is `0` when there are no spans.

## Notes
- Spans can be given in any order.
- Two spans touch when one ends exactly where the other starts. `[0, 5]` and `[5, 8]` touch, so they make one block.
- `[0, 1]` and `[2, 3]` share no point, because nothing is between `1` and `2` that belongs to either span. They are two blocks.
- A span can join a block even when it does not touch the span next to it in the list, because it may overlap another span in the block.
- The exact method, step by step:
  1. If there are no spans, return `0`.
  2. Sort the spans by start. If two spans have the same start, put the one with the smaller end first.
  3. Start with `1` block. Let `end` be the end of the first span.
  4. For each next span `[a, b]`: if `a` is bigger than `end`, add `1` block and set `end` to `b`. Otherwise set `end` to the bigger of `end` and `b`.
  5. Return the number of blocks.
- When every span has `a <= b`, this counts the separate blocks. A span with `a > b` is not in order. The method still applies to it.

## Examples
- `block_count([[0, 1], [2, 3]])` returns `2` — the spans share no point, so they stay apart.
- `block_count([[0, 3], [4, 5], [2, 4]])` returns `1` — `[2, 4]` overlaps `[0, 3]` and touches `[4, 5]`, so all three join.
- `block_count([[0, 9], [9, 9]])` returns `1` — `[9, 9]` touches the end of `[0, 9]`, so they join.

## Constraints
- `0 <= len(spans) <= 20`
- Each item of `spans` is a pair `[a, b]` with `0 <= a <= 100` and `0 <= b <= 100`.
