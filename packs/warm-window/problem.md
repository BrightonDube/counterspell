# The Warm Window

## Task
You are given a list of numbers and a window width. A window is a group of exactly `width` numbers that sit next to each other in the list. The total of a window is the sum of its numbers.

Write `warmest_window(readings, width)`. Return the largest total that any window has.

## Input
- `readings` (list of integers): each number is from `0` to `99`. It may be empty. At most `40` numbers.
- `width` (integer): the number of numbers in a window, from `1` to `40`.

## Output
An integer: the largest window total. It is `0` when the list has fewer than `width` numbers, because then no window fits.

## Notes
- Only windows of exactly `width` numbers count. A shorter group at the end of the list is not a window.
- A window may start at any position, as long as all `width` numbers are inside the list.
- If a window fits, the answer is the largest total even when it is `0`.

## Examples
- `warmest_window([3, 1, 4, 1, 5], 2)` returns `6` — the windows add up to `4`, `5`, `5` and `6`. The last one is `1 + 5 = 6`, the largest.
- `warmest_window([2, 2, 2], 4)` returns `0` — the list has 3 numbers, so no window of 4 fits.
- `warmest_window([7], 1)` returns `7` — the only window is the single number `7`.

## Constraints
- `0 <= len(readings) <= 40`
- Each number is from `0` to `99`.
- `1 <= width <= 40`
