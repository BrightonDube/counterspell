# The Rune Lineup

## Task
You have a row of candles, and each candle has a mark. The marks can repeat, but the candles themselves are different from one another. Put all the candles in a row so that no two candles next to each other have the same mark. Write `lineups(marks)` and return how many different rows there are.

## Input
- `marks` (list of integers): the mark of each candle. It may be empty. At most `8` items. Each is from `0` to `20`.

## Output
An integer: the number of different orders of the candles with no two equal marks next to each other.

## Notes
- Candles with the same mark are still different candles, so swapping them gives a different row.
- If there is only one candle, there is one row.
- If there are no candles, there is one row: the empty row.

## Examples
- `lineups([1, 2, 3])` returns `6`. All marks are different, so every one of the `3! = 6` orders works.
- `lineups([1, 1, 2])` returns `2`. Call the two `1` candles `1a` and `1b`. The two `1` candles may not be next to each other, so `2` goes in the middle: `1a, 2, 1b` and `1b, 2, 1a`.
- `lineups([1, 1])` returns `0`. The two candles with mark `1` must be next to each other.

## Constraints
- `0 <= len(marks) <= 8`, `0 <= marks[i] <= 20`
