# The Vector Clock

## Task
You are given two lists of counters, `a` and `b`, which can have different lengths. Compare only positions that exist in both lists. List `a` is before list `b` when every compared counter in `a` is at most the matching counter in `b`, and at least one is smaller. Write `clock_cmp(a, b)` and return `0` if all compared counters match, `-1` if `a` is before `b`, `1` if `b` is before `a`, and `2` if neither is before the other.

## Input
- `a` (list of integers): the counters. It may be empty. At most `6` items. Each is from `0` to `60`.
- `b` (list of integers): the counters, with the same limits as `a`.

## Output
An integer: `0` when all compared counters match, `-1` when `a` is before `b`, `1` when `b` is before `a`, and `2` when neither is before the other.

## Notes
- Compare the counters position by position. Ignore any extra counters at the end of the longer list.
- If some position has `a` smaller and another position has `a` larger, neither list is before the other.
- If either list is empty, there are no counters to compare, so return zero.

## Examples
- `clock_cmp([1, 0], [2, 0])` returns `-1` ; the first counter of `a` is smaller, and the second is equal. So `a` is before `b`.
- `clock_cmp([2, 0], [0, 2])` returns `2` ; `a` is larger at position `0` and smaller at position `1`, so neither is before the other.
- `clock_cmp([1, 1], [1, 1])` returns `0` ; every counter is equal.

## Constraints
- `0 <= len(a), len(b) <= 6`, tallies `0` to `60`
