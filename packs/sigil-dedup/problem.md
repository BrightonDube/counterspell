# The Sigil Tally

## Task
You are given a list of numbers that is sorted from smallest to largest, so equal numbers are next to each other. Write `distinct_sigils(marks)` and return how many different numbers the list contains.

## Input
- `marks` (list of integers): sorted from smallest to largest. It may be empty. At most `40` items. Each is from `0` to `99`.

## Output
An integer: the number of different values in the list. It is `0` for an empty list.

## Notes
- A number that appears several times is counted once.
- Equal numbers are always next to each other, because the list is sorted.

## Examples
- `distinct_sigils([1, 1, 2, 3, 3])` returns `3`. The different numbers are `1`, `2` and `3`.
- `distinct_sigils([4, 4, 4, 4])` returns `1`. Every number is `4`, so there is one different number.
- `distinct_sigils([2, 5, 7])` returns `3`. All three numbers are different.

## Constraints
- `0 <= len(marks) <= 40`, sorted smallest first
- `0 <= marks[i] <= 99`
