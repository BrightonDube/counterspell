# The Relay Gap

## Task
Write `relay_count(spans, gap)`. Each row `[start, end]` in `spans` is a request. You pick some requests and do them one after another, in time order, with no overlap. After a picked request ends at `e`, the next picked request must start at `e + gap` or later. Return the largest number of requests you can pick.

## Input
- `spans` (list of lists of integers): each row is `[start, end]`.
- `gap` (integer): the smallest allowed distance between the end of one pick and the start of the next.

## Output
Return the largest number of requests you can pick. Return `0` if `spans` is empty.

## Notes
- In every row, `start` is never more than `end`.
- With `gap = 0`, the next pick may start at the same number where the last pick ends. So two requests that end at the same number can both be picked when the second one is a single point (its start equals its end).
- With `gap = 1`, the next pick must start at least `1` after the end of the last pick.
- The rows may be in any order, and two rows may be the same.

## Examples
- `relay_count([[0, 1], [2, 3], [4, 5]], 1)` returns `3`. Each request starts exactly `1` after the last one ends, which is allowed.
- `relay_count([[0, 1], [2, 3], [4, 5]], 2)` returns `2`. After `[0, 1]` the next start must be `3` or more, so you can pick `[0, 1]` and `[4, 5]`.
- `relay_count([[0, 2], [2, 4], [4, 6]], 0)` returns `3`. With `gap = 0` each request may start where the last one ends.

## Constraints
- `0 <= len(spans) <= 20`
- Each row is `[start, end]` with `0 <= start <= end <= 100`.
- `0 <= gap <= 20`
