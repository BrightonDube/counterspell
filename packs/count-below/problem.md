# The Count Below

## Task
You are given a list of numbers sorted from smallest to largest, and one more number. Count how many items in the list are strictly smaller than that number.

Write `count_below(marks, toll)`. Here `marks` is the sorted list and `toll` is the number to compare with.

## Input
- `marks` (list of integers): the numbers, sorted from smallest to largest. Equal numbers may repeat. It may be empty. At most `40` items. `0 <= marks[i] <= 99`.
- `toll` (integer): the number to compare with. `0 <= toll <= 99`.

## Output
An integer from `0` to `len(marks)`: how many items of `marks` are smaller than `toll`. It is `0` when `marks` is empty.

## Notes
- Strictly smaller means an item that is equal to `toll` is not counted.
- Every copy of a repeated number is counted separately.
- The answer is a count, not a position in the list and not an item of the list.

## Examples
- `count_below([1, 2, 2, 4, 7], 4)` returns `3` — the items `1`, `2` and `2` are smaller than `4`. The `4` itself is not smaller.
- `count_below([1, 2, 2, 4, 7], 9)` returns `5` — every item is smaller than `9`.
- `count_below([], 5)` returns `0` — there are no items to count.

## Constraints
- `0 <= len(marks) <= 40`
- `0 <= marks[i] <= 99`, and `marks` is sorted from smallest to largest
- `0 <= toll <= 99`
