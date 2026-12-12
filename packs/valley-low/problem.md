# The Valley Low

## Task
Write `lowest_mark(rotated)`. The list `rotated` was sorted from small to large, then cut at one place and the two parts swapped. Return the smallest number in the list.

## Input
- `rotated` (list of integers): the rotated list. All numbers are different. The list has at least one number.

## Output
Return the smallest number in `rotated`.

## Notes
- The numbers are all different.
- The list is always a sorted list that was rotated by some amount. A rotation by `0` leaves the list sorted.

## Examples
- `lowest_mark([5, 7, 9, 1, 3])` returns `1`. The sorted list `1, 3, 5, 7, 9` was cut after `3` and the parts swapped.
- `lowest_mark([3, 4, 5, 6, 7])` returns `3`. This list was rotated by `0`, so it is still sorted and its first number is the smallest.
- `lowest_mark([2, 1])` returns `1`.

## Constraints
- `1 <= len(rotated) <= 40`
- `0 <= rotated[i] <= 99`, and all numbers are different.
