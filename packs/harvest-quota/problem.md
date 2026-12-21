# The Harvest Quota

## Task
You are given a list of positive numbers and a limit called `quota`. Choose a block of numbers that sit next to each other in the list. The numbers in the block must add up to at most `quota`.

Write `longest_harvest(marks, quota)`. Return the largest number of items that such a block can have.

## Input
- `marks` (list of integers): the numbers, in order. It may be empty. At most `40` items. `1 <= marks[i] <= 9`.
- `quota` (integer): the limit for the sum of the block. `0 <= quota <= 100`.

## Output
An integer: the length of the longest block of neighbouring items whose sum is at most `quota`. It is `0` when no single item fits, and also when `marks` is empty.

## Notes
- The items in the block must be next to each other. You cannot skip items.
- "At most `quota`" means a block whose sum is exactly `quota` is allowed.
- Every number is at least `1`, so a longer block always has a bigger sum than a shorter block inside it.
- The answer is a length, not a sum and not a position.

## Examples
- `longest_harvest([2, 1, 3, 1], 5)` returns `3` — the last three items `1, 3, 1` add up to `5`. No block of `4` items fits, because `2 + 1 + 3 + 1 = 7`.
- `longest_harvest([9], 8)` returns `0` — the only item is `9`, which is more than `8`, so no block fits.
- `longest_harvest([1, 1, 1], 3)` returns `3` — the whole list adds up to `3`, which is allowed.

## Constraints
- `0 <= len(marks) <= 40`
- `1 <= marks[i] <= 9`
- `0 <= quota <= 100`
