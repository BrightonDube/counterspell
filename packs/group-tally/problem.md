# The Group Tally

## Task
You are given a table of rows. Each row has a key and a value. Rows with the same key belong to one group. The total of a group is the sum of the values of all its rows.

Write `group_tally(rows)`. Return the largest group total.

## Input
- `rows` (list of pairs of integers): each item is `[key, value]` with `0 <= key <= 30` and `0 <= value <= 30`. It may be empty. At most `20` items.

## Output
An integer: the largest group total. It is `0` when `rows` is empty.

## Notes
- Group by the key, not by the value.
- Add up every row of a group, including rows with the same value.
- The answer is one total, not a key and not a list.
- Key `0` is a normal key. A group total can be `0`.

## Examples
- `group_tally([[1, 5], [2, 7], [1, 9], [3, 2]])` returns `14` — key `1` has the values `5` and `9`, which add up to `14`. Key `2` has `7` and key `3` has `2`.
- `group_tally([])` returns `0` — there are no rows, so there are no groups.
- `group_tally([[2, 3], [2, 4], [1, 1]])` returns `7` — key `2` adds up to `3 + 4 = 7`, and key `1` has `1`.

## Constraints
- `0 <= len(rows) <= 20`
- Each item of `rows` is a pair `[key, value]` with `0 <= key <= 30` and `0 <= value <= 30`.
