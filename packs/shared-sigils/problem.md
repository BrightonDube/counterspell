# The Shared Sigils

## Task
You are given two lists of numbers. Each list is already in order from low to high. Find the numbers that appear in both lists. List each shared number once.

Write `shared_marks(first, second)`. Return a list of the shared numbers, in order from low to high.

## Input
- `first` (list of integers): the first list. It is in order from low to high, and equal numbers sit next to each other. It may be empty. `0 <= first[i] <= 99`. There are at most `20` numbers.
- `second` (list of integers): the second list. Same rules as `first`.

## Output
A list of integers: every number that appears in `first` and also in `second`, each listed once, in order from low to high. The list is empty when no number is shared, and when either input list is empty.

## Notes
- A number that repeats inside one list still counts as one shared number. For example, if `2` appears three times in `first` and once in `second`, the answer holds `2` once.
- The answer has no repeated numbers.

## Examples
- `shared_marks([1, 1, 2, 4], [1, 2, 2, 3])` returns `[1, 2]` — both lists have `1` and `2`. The `4` is only in the first list and the `3` is only in the second list.
- `shared_marks([5], [5])` returns `[5]` — the only number is in both lists.
- `shared_marks([1, 2], [3, 4])` returns `[]` — the two lists have no number in common.

## Constraints
- `0 <= len(first) <= 20` and `0 <= len(second) <= 20`
- `0 <= first[i] <= 99` and `0 <= second[i] <= 99`
- each list is in order from low to high (equal numbers are allowed)
