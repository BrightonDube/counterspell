# The Ember Floor

## Task
Write `floor_sum(marks, k)` to add the `k` smallest numbers in `marks`. If fewer than `k` numbers are available, add all of them.

## Input
- `marks` (list of integers): the numbers to choose from.
- `k` (integer): the maximum number of values to add.

## Output
Return the sum as an integer. An empty list or `k = 0` returns `0`. The sum can be negative.

## Examples
- `floor_sum([5, 1, 4, 2, 3], 2)` returns `3`. The two smallest values are `1` and `2`.
- `floor_sum([7, 7, 7], 5)` returns `21`. Only three values are available, so add all three.
- `floor_sum([], 3)` returns `0`. No values are available to add.

## Constraints
- `0 <= len(marks) <= 40`
- `-999 <= marks[i] <= 999`
- `0 <= k <= 40`
