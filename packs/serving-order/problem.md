# The Order of Servings

## Task
A line of people is served from the front. You are given a list of steps. A step that is a positive number adds that number to the back of the line. A step that is `0` serves the number at the front of the line and removes it. Serving an empty line does nothing. Write `serve_order(ops)` and return the numbers that were served, in the order they were served.

## Input
- `ops` (list of integers): the steps, in order. It may be empty. At most `40` items. Each is `0` or a number from `1` to `99`.

## Output
A list of integers: the served numbers, with the first one served first. It is an empty list when nothing is served.

## Notes
- The line starts empty.
- The number served is always the one that has waited longest.
- Numbers still in the line at the end are not part of the result.

## Examples
- `serve_order([4, 3, 0, 2, 0])` returns `[4, 3]`. `4` and `3` join the line. The first `0` serves `4`. Then `2` joins, and the second `0` serves `3`. The `2` is still waiting.
- `serve_order([3, 0, 0])` returns `[3]`. The first `0` serves `3`. The second `0` finds the line empty, so it does nothing.
- `serve_order([])` returns `[]`. There are no steps, so nothing is served.

## Constraints
- `0 <= len(ops) <= 40`
- Each step is `0` or an integer from `1` to `99`.
