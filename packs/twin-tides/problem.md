# The Twin Tides

## Task
You are given two lists of numbers. Each list is already sorted from smallest to largest.

Write `merge_tides(first, second)`. Return one new list that holds every number from both lists, sorted from smallest to largest.

## Input
- `first` (list of integers): sorted from smallest to largest. Equal numbers may appear next to each other. Each is from `0` to `99`. It may be empty. At most `20` numbers.
- `second` (list of integers): in the same format. It may be empty. At most `20` numbers.

## Output
A list of integers: all the numbers of `first` and `second` together, sorted from smallest to largest. It is empty when both lists are empty.

## Notes
- Keep every number. If a number appears in both lists, or twice in one list, it appears that many times in the result.
- The two input lists must not be changed. Return a new list.

## Examples
- `merge_tides([1, 3], [2, 4])` returns `[1, 2, 3, 4]` — the numbers of the two lists take turns, because each next smallest number comes from the other list.
- `merge_tides([], [5])` returns `[5]` — the first list is empty, so the result is just the second list.
- `merge_tides([1, 1], [1])` returns `[1, 1, 1]` — all three `1`s are kept.

## Constraints
- `0 <= len(first) <= 20` and `0 <= len(second) <= 20`
- Each number is from `0` to `99`, and each list is sorted from smallest to largest.
