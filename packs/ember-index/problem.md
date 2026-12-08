# The Ember Index

## Task
You are given a list of numbers sorted from smallest to largest, with no repeats, and a number `target`. Find where `target` is in the list.

Write `find_ember(embers, target)`. Return the index of `target`. Indexes start at `0`. If `target` is not in the list, return `-1`.

## Input
- `embers` (list of integers): the numbers, in strictly increasing order, so no number repeats. It may be empty. At most `40` items. `-99 <= embers[i] <= 99`.
- `target` (integer): the number to find. `-99 <= target <= 99`.

## Output
An integer: the index of `target` in `embers`, or `-1` if `target` is not in the list. An empty list always gives `-1`.

## Notes
- Indexes start at `0`. The first item has index `0`.
- `-1` means "not found". It is never a valid index.
- `target` can be missing even when it lies between two numbers of the list, or is smaller or bigger than all of them.

## Examples
- `find_ember([1, 3, 5, 7, 9], 5)` returns `2` — `5` is the third item, so its index is `2`.
- `find_ember([1, 3, 5, 7], 8)` returns `-1` — `8` is not in the list.
- `find_ember([], 3)` returns `-1` — the list is empty.

## Constraints
- `0 <= len(embers) <= 40`
- `-99 <= embers[i] <= 99`, and `embers` is strictly increasing
- `-99 <= target <= 99`
