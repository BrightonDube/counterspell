# The Peak Torch

## Task
Write `peak_torch(heights)`. The numbers in `heights` always rise to one top and then fall. Return the index of the top.

## Input
- `heights` (list of integers): the heights, in order.

## Output
Return the zero-based index of the highest number in `heights`. Zero-based means the first number is at index `0`, the second is at index `1`, and so on.

## Notes
- The numbers rise strictly to one top, then fall strictly. Strictly means two neighbours are never equal.
- One side of the top may be empty. The top can be the first number (the list only falls) or the last number (the list only rises).
- The list always has at least two numbers.

## Examples
- `peak_torch([1, 4, 7, 9, 6, 3])` returns `3`. The numbers rise to `9` at index `3` and then fall.
- `peak_torch([2, 5, 1])` returns `1`. The top is `5`, at index `1`.
- `peak_torch([9, 1])` returns `0`. The list only falls, so the top is the first number.

## Constraints
- `2 <= len(heights) <= 40`
- `0 <= heights[i] <= 99`
