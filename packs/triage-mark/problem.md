# The Triage Mark

## Task
You are given a list of priority numbers. A lower number is more urgent. Write `next_mark(prios)` and return the position of the lowest number. Positions count from `0`. If several numbers share the lowest value, return the earliest position.

## Input
- `prios` (list of integers): the priority numbers, in order. It may be empty. At most `40` items. Each is from `0` to `99`.

## Output
An integer: the position of the smallest number, taking the first one if there is a tie. It is `-1` when the list is empty.

## Notes
- Return a position, not the value.
- If the smallest value appears more than once, return the position of its first appearance.

## Examples
- `next_mark([3, 1, 2])` returns `1` ; the lowest number is `1`, at position `1`.
- `next_mark([2, 2, 5])` returns `0` ; the lowest number is `2`. It appears at positions `0` and `1`, and the earlier one is returned.
- `next_mark([])` returns `-1` ; the list is empty, so there is no position.

## Constraints
- `0 <= len(prios) <= 40`, `0 <= prios[i] <= 99`
