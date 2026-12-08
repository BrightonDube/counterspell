# The Rune Dial

## Task
Numbers arrive one at a time. After each number arrives, look at all the numbers so far, sorted from smallest to largest. The median is the middle one. If there is an even number of them, the median is halfway between the two middle ones, which may not be a whole number. To keep the answers whole, write `run_median(marks)` and return a list with twice the median after each number.

## Input
- `marks` (list of integers): the numbers, in the order they arrive. It may be empty. At most `40` items. Each is from `-999` to `999`.

## Output
A list of integers with one entry for each number. After an odd count, the entry is twice the middle number. After an even count, it is the sum of the two middle numbers. It is an empty list for an empty input.

## Notes
- Each entry uses all the numbers that have arrived so far, and only those.
- Equal numbers each take their own place when sorted.
- Negative numbers are allowed.

## Examples
- `run_median([1, 3, 2])` returns `[2, 4, 4]`. After `1`, the middle is `1`, twice is `2`. After `3`, the two middles are `1` and `3`, which add up to `4`. After `2`, the sorted numbers are `1, 2, 3`, the middle is `2`, and twice is `4`.
- `run_median([5, 5])` returns `[10, 10]`. After the first `5`, twice the middle is `10`. After the second, the two middles are `5` and `5`, which add up to `10`.
- `run_median([])` returns `[]`. No numbers arrive.

## Constraints
- `0 <= len(marks) <= 40`, `-999 <= marks[i] <= 999`
