# The Rotated Pantry

## Task
Write `find_in_rotated(stores, target)`. The list `stores` was sorted from small to large, then cut at one place and the two parts swapped. Return the index of `target` in `stores`. If `target` is not in the list, return `-1`.

## Input
- `stores` (list of integers): the rotated list. All numbers are different. The list may be empty.
- `target` (integer): the number to look for.

## Output
Return the zero-based index of `target` in `stores`, or `-1` if it is not there.

## Notes
- The numbers are all different.
- The list is always a sorted list that was rotated by some amount. A rotation by `0` leaves the list sorted.
- `target` may or may not be in the list.

## Examples
- `find_in_rotated([5, 7, 9, 1, 3], 9)` returns `2`. The number `9` is at index `2`.
- `find_in_rotated([5, 7, 9, 1, 3], 4)` returns `-1`. The number `4` is not in the list.
- `find_in_rotated([4, 1, 2, 3], 4)` returns `0`. The number `4` is the first number in the list.

## Constraints
- `0 <= len(stores) <= 40`
- `0 <= stores[i] <= 99`, and all numbers in `stores` are different.
- `0 <= target <= 99`
