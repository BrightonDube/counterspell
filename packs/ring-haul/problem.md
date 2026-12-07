# The Ring Haul

## Task
You are given items arranged in a circle. Each item has a worth. You may take items, but you may not take two items that are next to each other. In a circle, the first item and the last item are also next to each other. Find the largest total worth you can take.

Write `ring_haul(marks)`. Return that largest total.

## Input
- `marks` (list of integers): `marks[i]` is the worth of item `i`, in order around the circle. It may be empty. `0 <= marks[i] <= 100`. There are at most `30` items.

## Output
An integer: the largest total worth of a set of items in which no two items are next to each other, counting the first and last items as neighbours. It is `0` when there are no items.

## Notes
- Two items are next to each other when their positions differ by `1`, such as `marks[2]` and `marks[3]`. The first item `marks[0]` and the last item `marks[len(marks) - 1]` are also next to each other.
- With one item, you may take it. An item is not next to itself.
- With two items, they are next to each other, so you take the larger one.
- You may take no items at all. That has a total of `0`.

## Examples
- `ring_haul([])` returns `0` — there are no items to take.
- `ring_haul([9, 1, 1, 9])` returns `10` — the two `9`s are next to each other in the circle, so take one `9` and one `1`: `9 + 1 = 10`.
- `ring_haul([2, 1, 1, 2])` returns `3` — the two `2`s are next to each other in the circle, so take one `2` and one `1`: `2 + 1 = 3`.

## Constraints
- `0 <= len(marks) <= 30`
- `0 <= marks[i] <= 100`
