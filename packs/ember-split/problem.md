# The Ember Split

## Task
Write `split_count(marks)`. Split the list `marks` into two groups so that every number goes into exactly one group, both groups have at least one number, and the two groups have the same total. Return how many different splits there are.

## Input
- `marks` (list of integers): the numbers to split.

## Output
Return the number of different splits. Return `0` if there is none.

## Notes
- Numbers are told apart by their position in the list, not by their value. Two `1`s at different positions are different numbers.
- A group may use numbers from anywhere in the list. They do not have to be next to each other. For example, `[1, 2, 1]` can be split into `{1, 1}` and `{2}`.
- A list with fewer than two numbers has no split, so the answer is `0`.
- Swapping the two groups does not make a new split. `{first, second}` against `{third}` is the same split as `{third}` against `{first, second}`.
- A `0` still has a position. It can go into either group. If the list has at least one number that is not `0`, each `0` doubles the number of splits.
- If every number is `0`, any way of putting them into two groups that each have at least one number is a split. A list of `n` zeros has `2^(n-1) - 1` splits.

## Examples
- `split_count([1, 1, 2])` returns `1`. The groups are `{1, 1}` and `{2}`, and both total `2`.
- `split_count([1, 2, 3])` returns `1`. The groups are `{3}` and `{1, 2}`, and both total `3`.
- `split_count([1, 2])` returns `0`. The total is `3`, which is odd, so the two groups can never be equal.

## Constraints
- `0 <= len(marks) <= 16`
- `0 <= marks[i] <= 20`
