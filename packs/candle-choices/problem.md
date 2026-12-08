# The Candle Choices

## Task
There are `n` different candles. You must pick exactly `k` of them. The order of the picks does not matter. Write `pick_ways(n, k)` and return how many different groups of `k` candles you can pick.

## Input
- `n` (integer): the number of candles. `0 <= n <= 20`.
- `k` (integer): how many candles to pick. `0 <= k <= 20`.

## Output
An integer: the number of different groups of `k` candles that can be picked from `n`.

## Notes
- Two groups are the same if they contain the same candles, in any order.
- If `k` is `0`, there is exactly one group: the group with no candles, even when `n` is also zero.
- If `k` is larger than `n`, there are no groups.

## Examples
- `pick_ways(4, 2)` returns `6`. Call the candles `1` to `4`. The pairs are `1 2`, `1 3`, `1 4`, `2 3`, `2 4` and `3 4`.
- `pick_ways(3, 0)` returns `1`. Picking no candles can be done in exactly one way.
- `pick_ways(2, 5)` returns `0`. You cannot pick `5` candles from only `2`.

## Constraints
- `0 <= n <= 20`, `0 <= k <= 20`
