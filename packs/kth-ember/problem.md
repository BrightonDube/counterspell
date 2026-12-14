# The Kth Ember

## Task
Write `kth_mark(marks, k)` to return the value at rank `k` when the list is sorted from smallest to largest. The smallest value has rank `1`. Equal values take up separate ranks.

## Input
- `marks` (list of integers): the values to rank.
- `k` (integer): the requested rank.

## Output
Return the value at that rank. If `k = 0` or `k` exceeds the number of values, return `-1`.

## Examples
- `kth_mark([5, 1, 4, 2, 3], 2)` returns `2`. The sorted list starts with `1`, then `2`.
- `kth_mark([4, 4, 4], 2)` returns `4`. Each copy has its own rank.
- `kth_mark([7], 2)` returns `-1`. Only the first rank exists.

## Constraints
- `0 <= len(marks) <= 40`
- `-999 <= marks[i] <= 999`
- `0 <= k <= 40`
