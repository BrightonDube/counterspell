# The Vault Split

## Task
You are given a list of positive whole numbers. Put every number into one of two groups. Add up the numbers in each group. The two sums will usually differ.

Write `split_diff(marks)`. Return the smallest difference between the two sums that any split can give.

## Input
- `marks` (list of integers): each number is from `1` to `100`. It may be empty. At most `24` numbers.

## Output
An integer: the smallest possible difference between the sum of one group and the sum of the other. It is `0` when the two sums can be equal.

## Notes
- Every number goes into exactly one group. A group may be empty. For example, a list of one number has that number in one group and nothing in the other.
- Equal numbers are separate numbers. Each one is placed on its own.
- For an empty list both groups are empty, so the answer is `0`.

## Examples
- `split_diff([1, 2, 7])` returns `4` — put `1` and `2` in one group (sum `3`) and `7` in the other (sum `7`). The difference is `4`, and no split does better.
- `split_diff([1, 5, 11, 5])` returns `0` — put `1`, `5` and `5` in one group (sum `11`) and `11` in the other (sum `11`). The sums are equal.
- `split_diff([7, 3])` returns `4` — put `7` in one group and `3` in the other. The difference is `4`.

## Constraints
- `0 <= len(marks) <= 24`
- Each number is from `1` to `100`.
