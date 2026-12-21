# The Key Count

## Task
You are given a table. Each row has a key and a value. Several rows can have the same key. Count how many different keys the table has.

Write `key_count(rows)`. Return that count.

## Input
- `rows` (list of pairs of integers): `rows[i] = [key, value]` is one row. `0 <= key <= 30` and `0 <= value <= 30`. It may be empty. There are at most `20` rows.

## Output
An integer: the number of different `key` values in the table. It is `0` when the table is empty.

## Notes
- Only the key decides whether two rows are about the same key. The value does not matter.
- Two rows with the same key count once, even if their values are different.
- The key `0` is an ordinary key and counts like any other.

## Examples
- `key_count([[1, 5], [2, 7], [1, 9], [3, 0]])` returns `3` — the keys are `1`, `2`, `1` and `3`. There are three different keys.
- `key_count([])` returns `0` — the table is empty, so there are no keys.
- `key_count([[2, 2], [2, 2]])` returns `1` — both rows have the key `2`.

## Constraints
- `0 <= len(rows) <= 20`, and every row has exactly `2` numbers: `[key, value]`
- `0 <= key <= 30` and `0 <= value <= 30`
