# The Rank Gain

## Task
You are given a list `rels` of scores for items in a ranked list, and a depth `k`. Only the first `k` items count. The item at position `i` (counting from `0`) is worth its score times `k - i`. Write `rank_gain(rels, k)` and return the total of these values for the counted items.

## Input
- `rels` (list of integers): the scores, in ranked order. It may be empty. At most `24` items. Each is from `0` to `9`.
- `k` (integer): how many items count. `0 <= k <= 30`.

## Output
An integer: the sum of `rels[i] * (k - i)` for every position `i` from `0` up to, but not including, the smaller of `k` and `len(rels)`.

## Notes
- The first item has the biggest multiplier, `k`. The multiplier goes down by `1` for each later position.
- If `k` is larger than the list, only the items that exist are counted.
- If `k` is `0` or the list is empty, nothing is counted.

## Examples
- `rank_gain([5, 3, 1], 3)` returns `22`. The three items are worth `5 * 3`, `3 * 2` and `1 * 1`, which is `15 + 6 + 1`.
- `rank_gain([4, 4], 4)` returns `28`. There are only two items. They are worth `4 * 4` and `4 * 3`, which is `16 + 12`.
- `rank_gain([], 2)` returns `0`. There are no items.

## Constraints
- `0 <= len(rels) <= 24`, `0 <= rels[i] <= 9`, `0 <= k <= 30`
