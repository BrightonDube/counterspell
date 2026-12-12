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
- A long request can cover the numbers of many short requests. Picking it can stop you from picking more requests in total.
- The rows may be in any order, and two rows may be the same.

## Examples
- `pick_count([[0, 1], [3, 4], [6, 7]])` returns `3`. No two requests share a number, so you can pick all three.
- `pick_count([[0, 3], [2, 5], [6, 8]])` returns `2`. The first two share `2` and `3`, so you can pick only one of them. The last request fits with either.
- `pick_count([[0, 2], [1, 3]])` returns `1`. The two requests share `1` and `2`, so you can pick only one.

## Constraints
- `0 <= len(spans) <= 20`
- Each row is `[start, end]` with `0 <= start <= end <= 100`.
