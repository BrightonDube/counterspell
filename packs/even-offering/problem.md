# The Even Offering

## Task
Write `smallest_largest(offers, parts)`. Split the list `offers` into exactly `parts` groups. Each group is a block of neighbouring numbers, and no group is empty. The total of a group is the sum of its numbers. Return the smallest possible value of the largest group total.

## Input
- `offers` (list of integers): the numbers to split, in order.
- `parts` (integer): how many groups to make.

## Output
Return the smallest value that the largest group total can have, over all ways to split the list.

## Notes
- The list is never empty.
- `parts` is at least `1` and at most the length of the list.
- Every number is positive (at least `1`).
- You may not reorder the numbers. Each group is a block of neighbours.

## Examples
- `smallest_largest([2, 3, 1, 4, 1], 2)` returns `6`. Split into `[2, 3, 1]` and `[4, 1]`. The totals are `6` and `5`, and no split does better.
- `smallest_largest([7, 7, 7], 3)` returns `7`. Each group has one number, so the largest total is `7`.
- `smallest_largest([1, 2, 3], 1)` returns `6`. With one group, the group holds every number.

## Constraints
- `1 <= len(offers) <= 40`
- `1 <= offers[i] <= 99`
- `1 <= parts <= len(offers)`
