# The Highest Floor

## Task
You are given a list of numbers sorted from smallest to largest, and a number `reach`. Find the biggest number in the list that is not more than `reach`.

Write `highest_floor(steps, reach)`. Return that number. If every number in the list is bigger than `reach`, return `-1`.

## Input
- `steps` (list of integers): the numbers, sorted from smallest to largest. Equal numbers may repeat. It may be empty. At most `40` items. `0 <= steps[i] <= 99`.
- `reach` (integer): the limit. `0 <= reach <= 99`.

## Output
An integer: the biggest item of `steps` that is less than or equal to `reach`. It is `-1` when there is no such item. An empty list gives `-1`.

## Notes
- "Not more than `reach`" means an item equal to `reach` is allowed.
- You return the number itself, not its position in the list.
- `-1` means "none". It can never be an item of the list, because every item is at least `0`.

## Examples
- `highest_floor([1, 3, 3, 7, 9], 6)` returns `3` — the items `1`, `3` and `3` are not more than `6`. The biggest of them is `3`.
- `highest_floor([5, 7, 9], 4)` returns `-1` — every item is more than `4`.
- `highest_floor([5, 7, 9], 9)` returns `9` — the item `9` equals `reach`, which is allowed.

## Constraints
- `0 <= len(steps) <= 40`
- `0 <= steps[i] <= 99`, and `steps` is sorted from smallest to largest
- `0 <= reach <= 99`
