# The Null Join

## Task
You are given two lists of rows, `a` and `b`. Each row is a pair `[key, value]`. A pair of rows, one from `a` and one from `b`, matches when their keys are equal. The key `-1` means "no key", and a row with no key never matches anything, not even another row with no key. Write `null_join(a, b)` and return the number of matching pairs.

## Input
- `a` (list of pairs of integers): each item is `[key, value]`. It may be empty. At most `20` rows. Each number is from `-1` to `30`.
- `b` (list of pairs of integers): each item is `[key, value]`, with the same limits as `a`. The two lists can have different lengths.

## Output
An integer: the number of pairs of rows, one from `a` and one from `b`, with equal keys that are not `-1`.

## Notes
- Only the key (the first number) is compared. The value (the second number) never matters.
- A row in `a` pairs with every row in `b` that has the same key. Repeated keys give several pairs.
- A key of `-1` never matches. Two rows that both have key `-1` do not form a pair.

## Examples
- `null_join([[1, 5], [-1, 9]], [[-1, 3], [1, 7]])` returns `1` ΓÇö the rows with key `1` match. The rows with key `-1` do not match.
- `null_join([[-1, 1]], [[-1, 2]])` returns `0` ΓÇö both keys are `-1`, which never matches.
- `null_join([[1, 1], [1, 2]], [[1, 3], [1, 4]])` returns `4` ΓÇö each of the 2 rows in `a` matches each of the 2 rows in `b`.

## Constraints
- `0 <= len(a), len(b) <= 20`
- Every row is `[key, value]` with `-1 <= key, value <= 30`.
