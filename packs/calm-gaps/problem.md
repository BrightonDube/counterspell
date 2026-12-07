# The Calm Gaps

## Task
You are given a row of items. Each item has a worth. You may take items, but you may not take two items that sit next to each other in the row. Find the largest total worth you can take.

Write `calm_haul(marks)`. Return that largest total.

## Input
- `marks` (list of integers): `marks[i]` is the worth of item `i`, in row order. It may be empty. `0 <= marks[i] <= 100`. There are at most `30` items.

## Output
An integer: the largest total worth of a set of items in which no two items are next to each other. It is `0` when the row is empty.

## Notes
- Two items are next to each other when their positions differ by `1`, such as `marks[2]` and `marks[3]`. Items with one item between them, such as `marks[2]` and `marks[4]`, are not next to each other.
- You may take no items at all. That has a total of `0`.

## Examples
- `calm_haul([])` returns `0` — there are no items to take.
- `calm_haul([2, 7, 9, 3, 1])` returns `12` — take the items worth `2`, `9` and `1`. None of them are next to each other, and `2 + 9 + 1 = 12`.
- `calm_haul([1, 2, 3, 1])` returns `4` — take the first `1` and the `3`. They are not next to each other, and `1 + 3 = 4`.

## Constraints
- `0 <= len(marks) <= 30`
- `0 <= marks[i] <= 100`
