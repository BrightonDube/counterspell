# The Closest Quota

## Task
You are given a list of numbers sorted from smallest to largest, and a target number. Pick any two items from the list and add them. The two items must be in two different positions, but their values can be equal.

Write `nearest_pair(marks, quota)`. Return the sum that is closest to `quota`. If two different sums are equally close, return the smaller sum. If the list has fewer than two items, return `0`.

## Input
- `marks` (list of integers): the numbers, sorted from smallest to largest. Equal numbers may repeat. It may be empty. At most `40` items. `0 <= marks[i] <= 50`.
- `quota` (integer): the target. `0 <= quota <= 100`.

## Output
An integer: the sum of two items that is closest to `quota`. It is `0` when `marks` has fewer than two items.

## Notes
- A sum is closer when `abs(sum - quota)` is smaller. A sum above the target and a sum below it can both be the closest.
- If two different sums have the same distance from `quota`, return the smaller sum.
- You return a sum, not the two items and not the target.
- A sum of `0` can be a real answer, for example when the pair is `0` and `0`.

## Examples
- `nearest_pair([1, 3, 5, 8], 10)` returns `9` — the pair sums are `4`, `6`, `9`, `8`, `11` and `13`. The sums `9` and `11` are both `1` away from `10`. The smaller one, `9`, is returned.
- `nearest_pair([2, 4], 9)` returns `6` — there is only one pair, `2 + 4`, so the answer is `6`.
- `nearest_pair([7], 3)` returns `0` — a list with one item has no pair.

## Constraints
- `0 <= len(marks) <= 40`
- `0 <= marks[i] <= 50`, and `marks` is sorted from smallest to largest
- `0 <= quota <= 100`
