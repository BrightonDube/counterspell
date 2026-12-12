# The Ember Split

## Task
Write `split_count(marks)`. Split the list `marks` into two groups so that every number goes into exactly one group, both groups have at least one number, and the two groups have the same total. Return how many different splits there are.

## Input
- `marks` (list of integers): the numbers to split.

## Output
Return the number of different splits. Return `0` if there is none.

## Notes
- Numbers are told apart by their place in the list, not by their value. Two `1`s at different places are different numbers.
- Swapping the two groups does not make a new split. `{first, second}` against `{third}` is the same split as `{third}` against `{first, second}`.
- A `0` still has a place. It can go into either group, so each `0` doubles the number of splits.

## Examples
- `split_count([1, 1, 2])` returns `1`. The groups are `{1, 1}` and `{2}`, and both total `2`.
- `split_count([1, 2, 3])` returns `1`. The groups are `{3}` and `{1, 2}`, and both total `3`.
- `split_count([1, 2])` returns `0`. The total is `3`, which is odd, so the two groups can never be equal.

## Constraints
- `0 <= len(marks) <= 16`
- `0 <= marks[i] <= 20`
