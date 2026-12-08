# The Ember Slate

## Task
You are given a list of numbers. You may pick some of them, keeping the order they have in the list, and you may skip any number. Your picks must be strictly increasing: each pick must be bigger than the pick before it.

Write `slate_len(marks)`. Return the largest number of picks you can make.

## Input
- `marks` (list of integers): the numbers, in order. It may be empty. At most `30` items. `0 <= marks[i] <= 1000`.

## Output
An integer: the length of the longest strictly increasing choice of numbers, taken in list order. It is `0` when `marks` is empty. It is at least `1` for any other list, because one number alone is a valid pick.

## Notes
- Picks keep the order of the list, but they do not have to be next to each other. You may skip numbers.
- Strictly increasing means each pick is bigger than the one before it. Two equal numbers cannot both be picked one after the other.
- You return the length of the longest choice, not the choice itself.

## Examples
- `slate_len([])` returns `0` — there is nothing to pick.
- `slate_len([3, 2, 1])` returns `1` — every number is smaller than the one before it, so you can pick only one.
- `slate_len([1, 3, 2, 4, 3, 5])` returns `4` — for example pick `1`, `2`, `4`, `5`. Each pick is bigger than the one before it, and they stay in list order.

## Constraints
- `0 <= len(marks) <= 30`
- `0 <= marks[i] <= 1000`
