# The Norm Rite

## Task
You are given a list of non-negative integers. Let `total` be their sum. When `total` is positive, the share of each number is `floor(number * 100 / total)`, which means `number * 100 / total` rounded down to a whole number. Because the shares are rounded down, they can add up to less than `100`. Write `norm_rite(v)` and return `100` minus the sum of the shares.

## Input
- `v` (list of integers): the numbers. It may be empty. At most `24` items. Each is from `0` to `40`.

## Output
An integer: `100` minus the sum of the shares. It is `0` when `total` is not positive, which means the list is empty or every number is `0`.

## Notes
- Round each share down on its own, then add them up.
- If `total` is `0`, there are no shares to compute, and the answer is `0`.

## Examples
- `norm_rite([1, 3, 6])` returns `0`. The total is `10`. The shares are `10`, `30` and `60`, which add up to `100`, so nothing is left over.
- `norm_rite([1, 1, 1])` returns `1`. The total is `3`. Each share is `33.3...` rounded down to `33`, which adds up to `99`, so `1` is left over.
- `norm_rite([])` returns `0`. The list is empty, so the total is not positive.

## Constraints
- `0 <= len(v) <= 24`, `0 <= v[i] <= 40`
