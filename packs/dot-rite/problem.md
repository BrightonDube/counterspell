# The Dot Rite

## Task
Two lists describe two long rows of numbers, but they only write down the numbers that matter. Each entry is a pair `[position, value]`. A position that is not written down has the value `0`.

Write `dot_sparse(a, b)`. Look at every position that appears in both `a` and `b`. Multiply the two values at that position, and return the sum of those products.

## Input
- `a` (list of lists of integers): each inner list is `[position, value]`, with both numbers from `-40` to `40`. It may be empty. At most `20` entries.
- `b` (list of lists of integers): the same format as `a`.

## Output
An integer: the sum, over every position that appears in both lists, of (the value in `a`) × (the value in `b`). It is `0` when no position appears in both lists.

## Notes
- The entries are not sorted, and a position may appear more than once in the same list. If it does, the last entry with that position is the one that counts. The earlier ones are ignored.
- A position that appears in only one list adds nothing.
- Values and positions can be negative or zero. A value of `0` makes its product `0`.

## Examples
- `dot_sparse([[0, 3], [2, 5]], [[0, 4], [1, 7], [2, 1]])` returns `17` — positions `0` and `2` are in both lists. The products are `3 × 4 = 12` and `5 × 1 = 5`, and `12 + 5 = 17`. Position `1` is only in `b`, so it adds nothing.
- `dot_sparse([], [[0, 1]])` returns `0` — the first list is empty, so no position is in both lists.
- `dot_sparse([[3, 2]], [[0, 9]])` returns `0` — the positions `3` and `0` are different, so no position is in both lists.

## Constraints
- `0 <= len(a) <= 20` and `0 <= len(b) <= 20`
- Every entry is a list of exactly `2` numbers, `[position, value]`, with both numbers from `-40` to `40`.
