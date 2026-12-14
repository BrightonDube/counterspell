# The Depend Rite

## Task
You are given a table of rows. Each row has two numbers, `x` and `y`. The table is consistent if every `x` always comes with the same `y`. The table is not consistent if some `x` comes with two different values of `y`.

Write `depend_rite(rows)`. Return `1` if the table is consistent and `0` if it is not.

## Input
- `rows` (list of pairs of integers): each item is `[x, y]` with `0 <= x <= 30` and `0 <= y <= 30`. It may be empty. At most `20` items.

## Output
`1` if every `x` has only one `y` in the table, otherwise `0`. An empty table is consistent, so it returns `1`.

## Notes
- The same row can appear more than once. Two identical rows do not break consistency.
- Different `x` values can share the same `y`.
- Only the direction `x` to `y` matters. It does not matter if one `y` comes with several different `x` values.
- Compare each row with the earlier rows that have the same `x`.

## Examples
- `depend_rite([[1, 5], [2, 7], [1, 9]])` returns `0` — `x = 1` comes with `y = 5` and with `y = 9`.
- `depend_rite([[1, 5], [1, 5], [2, 7]])` returns `1` — `x = 1` appears twice, always with `y = 5`.
- `depend_rite([])` returns `1` — there are no rows, so nothing can disagree.

## Constraints
- `0 <= len(rows) <= 20`
- Each item of `rows` is a pair `[x, y]` with `0 <= x <= 30` and `0 <= y <= 30`.
