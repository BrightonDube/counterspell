# The Sorted Embers

## Task
You are given a list of integers sorted from smallest to largest. Some of them may be negative. Write `ordered_squares(readings)` and return a list of the square of every number, sorted from smallest to largest.

## Input
- `readings` (list of integers): sorted from smallest to largest. It may be empty. At most `40` items. Each is from `-9` to `9`.

## Output
A list of integers: the square of each number in `readings`, sorted from smallest to largest. It is an empty list when `readings` is empty.

## Notes
- A negative number squared becomes positive, so the order of the squares can differ from the order of the input.
- Equal squares each stay in the list. For example, `-2` and `2` both give `4`.

## Examples
- `ordered_squares([-3, -1, 2])` returns `[1, 4, 9]`. The squares are `9`, `1` and `4`. Sorted, they are `1`, `4`, `9`.
- `ordered_squares([0, 2, 4])` returns `[0, 4, 16]`. The squares `0`, `4`, `16` are already in order.
- `ordered_squares([-2, -1])` returns `[1, 4]`. The squares are `4` and `1`. The order flips, so the answer is `1`, `4`.

## Constraints
- `0 <= len(readings) <= 40`, sorted smallest first
- `-9 <= readings[i] <= 9`
