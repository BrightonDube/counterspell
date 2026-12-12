# The Rush Slots

## Task
Write `pick_count(spans)`. Each row `[start, end]` in `spans` is a request that covers every whole number from `start` to `end`, including both ends. Pick as many requests as you can so that no two picked requests cover the same number. Return how many requests you can pick.

## Input
- `spans` (list of lists of integers): each row is `[start, end]`.

## Output
Return the largest number of requests that can be picked so that no number is covered twice. Return `0` if `spans` is empty.

## Notes
- In every row, `start` is never more than `end`.
- Two requests that touch at one number share that number. For example, `[0, 1]` and `[1, 2]` both cover `1`, so you cannot pick both.
- The rows may be in any order, and two rows may be the same.

## Examples
- `pick_count([[0, 1], [1, 2], [2, 3]])` returns `2`. You can pick `[0, 1]` and `[2, 3]`. The middle request shares `1` with the first and `2` with the last.
- `pick_count([[0, 10], [1, 2], [3, 4], [5, 6], [7, 8], [9, 10]])` returns `5`. Skip the long request and pick the five short ones.
- `pick_count([[0, 2], [1, 3]])` returns `1`. The two requests share `1` and `2`, so you can pick only one.

## Constraints
- `0 <= len(spans) <= 20`
- Each row is `[start, end]` with `0 <= start <= end <= 100`.
