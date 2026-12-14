# The Ward Rows

## Task
A row has `length` slots. You fill it with pieces that cover 1, 2 or 3 slots each, placed one after another from the left. The order of the pieces matters, so `1` then `2` is different from `2` then `1`. Write `row_ways(length)` and return how many different ways there are to fill the row exactly.

## Input
- `length` (integer): the number of slots. `0 <= length <= 30`.

## Output
An integer: the number of different ways to fill the row. A row of length `0` has exactly one way: place no pieces.

## Notes
- Each way is a list of piece sizes, each `1`, `2` or `3`, that adds up to `length`.
- Two ways are different when their lists are different, even if they use the same pieces in a different order.

## Examples
- `row_ways(0)` returns `1`. The row is already full, so the only way is to place no pieces.
- `row_ways(3)` returns `4`. The ways are `1 1 1`, `1 2`, `2 1` and `3`.
- `row_ways(4)` returns `7`. The ways are `1 1 1 1`, `1 1 2`, `1 2 1`, `2 1 1`, `2 2`, `1 3` and `3 1`.

## Constraints
- `0 <= length <= 30`
