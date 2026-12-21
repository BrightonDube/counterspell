# The Candle Ledger

## Task
You are given a list of numbers. Each number is a size that was written down in a log.

Write `top_burn(sizes)`. Return the number that appears most often in the list. If two or more numbers appear equally often, return the smallest of them.

## Input
- `sizes` (list of integers): each number is from `1` to `9`. It may be empty. At most `40` numbers.

## Output
An integer: the number that appears most often, as a number and not as a count. It is `0` when the list is empty.

## Notes
- Count how many times each number appears. The answer is the number with the highest count.
- On a tie, the smaller number wins, even if the larger number appears first in the list.

## Examples
- `top_burn([2, 7, 2, 3, 2, 7])` returns `2` — `2` appears three times, `7` twice and `3` once.
- `top_burn([4, 4, 9])` returns `4` — `4` appears twice and `9` once.
- `top_burn([5, 6, 5, 6])` returns `5` — `5` and `6` both appear twice, so the smaller one, `5`, is returned.

## Constraints
- `0 <= len(sizes) <= 40`
- Each number is from `1` to `9`.
