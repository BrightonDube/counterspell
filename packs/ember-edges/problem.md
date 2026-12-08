# The Ember Edges

## Task
You are given a list of numbers sorted from smallest to largest, and a number `target`. Equal numbers may repeat, so `target` can appear several times in a row. Find where that run of `target` starts and where it ends.

Write `ember_edges(embers, target)`. Return a list of two integers: the index of the first `target` and the index of the last `target`. Indexes start at `0`. If `target` is not in the list, return `[-1, -1]`.

## Input
- `embers` (list of integers): the numbers, sorted from smallest to largest. Equal numbers may repeat. It may be empty. At most `40` items. `0 <= embers[i] <= 99`.
- `target` (integer): the number to look for. `0 <= target <= 99`.

## Output
A list of two integers `[first, last]`. `first` is the index of the first `target` in the list. `last` is the index of the last `target`. If `target` appears only once, `first` and `last` are equal. If `target` does not appear, the answer is `[-1, -1]`. An empty list also gives `[-1, -1]`.

## Notes
- Indexes start at `0`. The last item of a list with `n` items has index `n - 1`.
- `last` is the index of the last `target` itself, not the index after it.
- `target` can be missing even when it lies between two numbers of the list, or is smaller or bigger than all of them.

## Examples
- `ember_edges([1, 3, 3, 3, 5], 3)` returns `[1, 3]` — the number `3` is at indexes `1`, `2` and `3`. The first is `1` and the last is `3`.
- `ember_edges([1, 3, 5], 4)` returns `[-1, -1]` — `4` is not in the list.
- `ember_edges([2, 2, 2], 2)` returns `[0, 2]` — every item is `2`, so the run goes from index `0` to index `2`.

## Constraints
- `0 <= len(embers) <= 40`
- `0 <= embers[i] <= 99`, and `embers` is sorted from smallest to largest
- `0 <= target <= 99`
