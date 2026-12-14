# The First Clear

## Task
You are given a list of heights sorted from shortest to tallest, and one more number, `mark`. Find the first item in the list whose height is at least `mark`.

Write `first_clear(heights, mark)`. Return the index of that item. Indexes start at `0`. If no item is tall enough, return the length of the list.

## Input
- `heights` (list of integers): the heights, sorted from smallest to largest. Equal numbers may repeat. It may be empty. At most `40` items. `0 <= heights[i] <= 99`.
- `mark` (integer): the height to reach. `0 <= mark <= 99`.

## Output
An integer from `0` to `len(heights)`: the index of the first item with `heights[i] >= mark`. If there is no such item, the answer is `len(heights)`. An empty list gives `0`.

## Notes
- "At least `mark`" means an item that is exactly `mark` tall counts.
- When several equal items are tall enough, return the index of the first of them.
- The answer is an index, not a count and not a height.
- `len(heights)` is not a real index. It only means that no item is tall enough.

## Examples
- `first_clear([2, 4, 4, 6], 4)` returns `1` — the first item that is at least `4` tall is the first `4`, at index `1`.
- `first_clear([2, 4, 6], 10)` returns `3` — no item is `10` or taller, so the answer is the length of the list.
- `first_clear([], 5)` returns `0` — the list is empty, so its length, `0`, is returned.

## Constraints
- `0 <= len(heights) <= 40`
- `0 <= heights[i] <= 99`, and `heights` is sorted from smallest to largest
- `0 <= mark <= 99`
