# The Row Join

## Task
You are given two tables, `a` and `b`. Each row of a table is a list of two numbers: a key and a value. A row of `a` and a row of `b` match when their keys are equal.

Write `row_join(a, b)`. Count every pair made of one row of `a` and one row of `b` whose keys are equal. Return that count.

## Input
- `a` (list of rows): the first table. Each row is `[key, value]`, two integers from `0` to `30`. It may be empty. At most `20` rows.
- `b` (list of rows): the second table, in the same format. It may be empty. At most `20` rows.

## Output
An integer: the number of pairs `(row of a, row of b)` with the same key. It is `0` when no keys match, or when either table is empty.

## Notes
- Only the first number of a row (the key) is compared. The second number (the value) is never compared.
- Rows are never merged. If `a` has 2 rows with key `k` and `b` has 3 rows with key `k`, they make 2 × 3 = 6 pairs.

## Examples
- `row_join([[1, 10], [2, 20], [1, 30]], [[1, 5], [3, 7], [1, 9]])` returns `4` — `a` has two rows with key `1` and `b` has two rows with key `1`, so they make 2 × 2 = 4 pairs. Key `2` has no partner in `b`, and key `3` has no partner in `a`.
- `row_join([], [[1, 2]])` returns `0` — `a` has no rows, so there is nothing to pair.
- `row_join([[1, 1]], [[1, 2], [1, 3]])` returns `2` — the one row of `a` has key `1`, and both rows of `b` have key `1`. That is 1 × 2 = 2 pairs.

## Constraints
- `0 <= len(a) <= 20` and `0 <= len(b) <= 20`
- every row has exactly two numbers: `0 <= key <= 30` and `0 <= value <= 30`
