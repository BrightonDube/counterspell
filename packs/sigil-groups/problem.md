# Sigil Groups

## Task
The digit sum of a number is the sum of its digits. For example, the digit sum of `47` is `4 + 7 = 11`. Put numbers with the same digit sum into the same group. Write `largest_sigil(markings)` and return the size of the largest group.

## Input
- `markings` (list of integers): the numbers. It may be empty. At most `40` items. Each is from `0` to `999`.

## Output
An integer: the number of numbers in the largest group. It is `0` for an empty list.

## Notes
- Different numbers can have the same digit sum, for example `47` and `83`.
- A number that appears several times counts each time.

## Examples
- `largest_sigil([47, 83, 29, 11])` returns `3`. The digit sums are `11`, `11`, `11` and `2`. Three numbers share the digit sum `11`.
- `largest_sigil([5, 6, 7])` returns `1`. The digit sums are `5`, `6` and `7`. Every group has one number.
- `largest_sigil([10, 10, 100])` returns `3`. All three numbers have digit sum `1`, so they are in one group.

## Constraints
- `0 <= len(markings) <= 40`
- `0 <= markings[i] <= 999`
