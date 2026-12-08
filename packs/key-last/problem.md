# The Key Last

## Task
You are given a list of rows. Each row is a pair `[key, value]`. Write `key_last(rows, k)` and return the value in the last row whose key is `k`. If no row has the key `k`, return `-1`.

## Input
- `rows` (list of pairs of integers): each `[key, value]` is one row. It may be empty. At most `20` rows. `0 <= key <= 30` and `0 <= value <= 30`.
- `k` (integer): the key to look for. `0 <= k <= 30`.

## Output
An integer: the value of the last row with the key `k`, or `-1` if no row has that key.

## Notes
- "Last" means the row that comes latest in the list, not the row with the largest value.
- A value can be `0`. A `0` is a real value. Only a missing key gives `-1`.

## Examples
- `key_last([[1, 5], [2, 7], [1, 9]], 1)` returns `9` ΓÇö rows 1 and 3 both have key `1`. The third row comes later, so its value `9` is returned.
- `key_last([[1, 5], [2, 7], [1, 9]], 3)` returns `-1` ΓÇö no row has key `3`.
- `key_last([], 1)` returns `-1` ΓÇö there are no rows.

## Constraints
- `0 <= len(rows) <= 20`
- `0 <= key <= 30` and `0 <= value <= 30` in every row
- `0 <= k <= 30`
