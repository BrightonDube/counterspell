# The Candle Compact

## Task
You are given a list of numbers and one unwanted number. Remove every item that equals the unwanted number. Return how many items are left.

Write `remaining_candles(marks, cursed)`. Here `marks` is the list and `cursed` is the unwanted number.

## Input
- `marks` (list of integers): the numbers in the list, in order. It may be empty. At most `40` items. `0 <= marks[i] <= 9`.
- `cursed` (integer): the unwanted number. `0 <= cursed <= 9`.

## Output
An integer from `0` to `len(marks)`: how many items of `marks` are not equal to `cursed`. It is `0` when `marks` is empty.

## Notes
- Remove every item that equals `cursed`, not only the first one.
- `cursed` may not appear in `marks` at all. Then nothing is removed.
- Return how many items are left, not how many were removed.

## Examples
- `remaining_candles([1, 2, 1, 3], 1)` returns `2` — the two `1`s are removed. The `2` and the `3` are left.
- `remaining_candles([5, 5], 5)` returns `0` — both items equal `5`, so none are left.
- `remaining_candles([1, 2, 3], 9)` returns `3` — no item equals `9`, so nothing is removed.

## Constraints
- `0 <= len(marks) <= 40`
- `0 <= marks[i] <= 9`
- `0 <= cursed <= 9`
