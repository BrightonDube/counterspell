# The Ember Partition

## Task
You have a list of numbers. Split all of them into exactly `ways` groups so that every group has the same total. Every number goes into exactly one group, and no group may be empty.

Write `partition_count(marks, ways)`. Return how many different splits there are.

## Input
- `marks` (list of integers): the numbers to split. It may be empty. `0 <= len(marks) <= 12`. `0 <= marks[i] <= 10`.
- `ways` (integer): how many groups to make. `1 <= ways <= 4`.

## Output
An integer: the number of different splits. It is `0` when no split works.

## Notes
- Two numbers with the same value are still different numbers. A split is decided by which positions in `marks` go together. In `[1, 1, 1, 1]`, putting the first and second `1` together is a different split from putting the first and third `1` together.
- The order of the groups does not matter. Swapping two whole groups does not make a new split.
- The answer is `0` when `marks` is empty, and also when `ways` is more than `len(marks)`, because every group needs at least one number.
- A `0` is a number like any other. It can go in any group.

## Examples
- `partition_count([1, 1, 2], 2)` returns `1` — the total is `4`, so each group must total `2`. The only split is `1, 1` and `2`.
- `partition_count([1, 1, 2, 2], 2)` returns `2` — each group must total `3`. The first `1` goes with either `2`, and the other `1` goes with the other `2`.
- `partition_count([1, 2, 3], 3)` returns `0` — each of the `3` groups must total `2`, but the number `3` is already too big.

## Constraints
- `0 <= len(marks) <= 12` and `0 <= marks[i] <= 10`
- `1 <= ways <= 4`
