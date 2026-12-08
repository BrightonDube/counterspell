# The Ember Drift

## Task
Write `drift_dark(marks)` to move every zero to the end of the list. Keep the nonzero numbers in their original relative order.

## Input
- `marks` (list of integers): the numbers to rearrange.

## Output
Return the rearranged list. It has the same length and the same values as the input. An empty input returns an empty list.

## Examples
- `drift_dark([1, 0, 2, 0, 3])` returns `[1, 2, 3, 0, 0]`. The nonzero numbers stay in order and both zeros move to the end.
- `drift_dark([0, 0])` returns `[0, 0]`. There are no nonzero numbers to move ahead of the zeros.
- `drift_dark([4, 5])` returns `[4, 5]`. There are no zeros to move.

## Constraints
- `0 <= len(marks) <= 40`
- `0 <= marks[i] <= 9`
