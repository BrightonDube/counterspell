# The Null Marks

## Task
You are given a list of rows. Each row is a pair `[key, value]`. A row has no value when its value is `-1`. Write `null_marks(rows)` and return how many rows have no value.

## Input
- `rows` (list of pairs of integers): each item is `[key, value]`. It may be empty. At most `20` rows. Each number is from `-1` to `30`.

## Output
An integer: the number of rows whose value (the second number) is `-1`.

## Notes
- Only the value counts. A row whose key (the first number) is `-1` but whose value is a real number is not counted.
- Several rows may have the same key.

## Examples
- `null_marks([[1, -1], [2, 5], [3, -1]])` returns `2` ΓÇö the first and third rows have value `-1`. The second row has value `5`.
- `null_marks([])` returns `0` ΓÇö there are no rows.
- `null_marks([[0, -1], [0, -1]])` returns `2` ΓÇö both rows have value `-1`. Having the same key does not matter.

## Constraints
- `0 <= len(rows) <= 20`
- Every row is `[key, value]` with `-1 <= key, value <= 30`.
