# Count the Pairs

## Task
You are given a list of numbers and a target number. A pair is two different positions `i` and `j` in the list, with `i < j`.

Write `count_pairs(values, target)`. Return how many pairs have values that add up to the target.

## Input
- `values` (list of integers): each number is from `-50` to `50`. It may be empty. At most `30` numbers.
- `target` (integer): from `-100` to `100`.

## Output
An integer: the number of pairs of positions whose two values add up to `target`. It is `0` when there is no such pair, and for an empty list.

## Notes
- A pair is made of positions, not of values. If the same value appears at two positions, those are two different positions and can make different pairs.
- Each pair of positions is counted once. The pair of positions `i` and `j` is the same pair as `j` and `i`.
- A position is never paired with itself.
- The numbers and the target can be negative or zero.

## Examples
- `count_pairs([1, 2, 3, 2], 4)` returns `2` — positions `0` and `2` hold `1 + 3`, and positions `1` and `3` hold `2 + 2`. Both add up to `4`.
- `count_pairs([5, 5], 10)` returns `1` — there is one pair of positions, and `5 + 5 = 10`.
- `count_pairs([-3, 3, 0], 0)` returns `1` — only positions `0` and `1` add up to `0`, because `-3 + 3 = 0`.

## Constraints
- `0 <= len(values) <= 30`
- Each number in `values` is from `-50` to `50`.
- `-100 <= target <= 100`
