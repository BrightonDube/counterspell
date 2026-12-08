# The Equal Embers

## Task
Write `balanced_span(embers)` to find the longest consecutive part of the list with an equal number of ones and twos. A consecutive part cannot skip any positions.

## Input
- `embers` (list of integers): every value is `1` or `2`.

## Output
Return the length of the longest balanced part. Return `0` if there is none, including when the list is empty.

## Examples
- `balanced_span([1, 2, 1, 1, 2])` returns `4`. The last four items contain two ones and two twos. The whole list has one extra one.
- `balanced_span([1, 1, 1])` returns `0`. No part contains a two.
- `balanced_span([2, 1])` returns `2`. The whole list contains one of each.

## Constraints
- `0 <= len(embers) <= 40`
- Each value is `1` or `2`.
