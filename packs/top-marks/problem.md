# The Top Marks

## Task
You are given a list of scores and a number `k`. Write `top_marks(scores, k)` and return the sum of the `k` highest scores. If the list has fewer than `k` scores, add all of them.

## Input
- `scores` (list of integers): the scores. It may be empty. At most `24` items. Each is from `-100` to `100`.
- `k` (integer): how many of the highest scores to add. `0 <= k <= 30`.

## Output
An integer: the sum of the `k` largest scores, or of all scores if there are fewer than `k`. It is `0` when the list is empty or `k` is `0`.

## Notes
- Scores can be negative. If the `k` highest scores include negative numbers, they are still added.
- Equal scores each take their own place. Two scores of `5` are two separate scores.

## Examples
- `top_marks([3, 9, 1, 7], 2)` returns `16` ; the two highest scores are `9` and `7`, and `9 + 7 = 16`.
- `top_marks([5, 5, 5], 4)` returns `15` ; there are only three scores, so all of them are added: `5 + 5 + 5`.
- `top_marks([], 3)` returns `0` ; there are no scores.

## Constraints
- `0 <= len(scores) <= 24`, `-100 <= scores[i] <= 100`, `0 <= k <= 30`
