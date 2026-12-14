# The Harvest Tally

## Task
Write `cross_pairs(rows)` to count how many pairs of individual sacks come from different rows. The order of the two sacks does not matter, so count each pair once.

## Input
- `rows` (list of integers): the number of sacks in each row.

## Output
Return the count as an integer. A list with fewer than two rows returns `0`.

## Examples
- `cross_pairs([2, 3])` returns `6`. Each of the two sacks in the first row can pair with each of the three in the second.
- `cross_pairs([1, 1, 1])` returns `3`. Each pair of rows contributes one pair of sacks.
- `cross_pairs([4, 0, 4])` returns `16`. Only the first and last rows contribute: four sacks times four sacks.

## Constraints
- `0 <= len(rows) <= 200`
- `0 <= rows[i] <= 500`
