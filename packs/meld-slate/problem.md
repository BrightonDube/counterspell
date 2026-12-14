# The Meld Slate

## Task
You are given two lists of numbers. Each list is already sorted from smallest to largest. Write `meld(a, b)` and return one list that holds every number from both lists, sorted from smallest to largest.

## Input
- `a` (list of integers): sorted from smallest to largest. It may be empty. At most `40` items. Each is from `-999` to `999`.
- `b` (list of integers): also sorted from smallest to largest with the same limits. The lists can have different lengths.

## Output
A list of integers: all the numbers from `a` and `b`, in ascending order.

## Notes
- Every number is kept. If a number appears in both lists, or twice in one list, it appears that many times in the result.
- If both lists are empty, the result is an empty list.

## Examples
- `meld([1, 3, 5], [2, 4])` returns `[1, 2, 3, 4, 5]`. Taking the smaller front number each time gives `1`, `2`, `3`, `4`, `5`.
- `meld([1, 2], [2, 3])` returns `[1, 2, 2, 3]`. The number `2` is in both lists, so it appears twice.
- `meld([], [4])` returns `[4]`. The first list is empty, so the result is the second list.

## Constraints
- `0 <= len(a), len(b) <= 40`, `-999 <= a[i], b[i] <= 999`
