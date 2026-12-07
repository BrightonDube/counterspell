# Twin Ledgers

## Task
You are given two tables of rows. Each row is `[key, amount]`. The same key can appear on many rows of one table. The total of a key in a table is the sum of the amounts on all the rows with that key. Count the keys whose total is the same in both tables.

Write `matching_totals(entries_a, entries_b)`. Return that count.

## Input
- `entries_a` (list of pairs of integers): the first table. `entries_a[i] = [key, amount]`. `0 <= key <= 50` and `0 <= amount <= 50`. It may be empty. There are at most `20` rows.
- `entries_b` (list of pairs of integers): the second table. Same rules as `entries_a`.

## Output
An integer: the number of keys that appear in both tables and have the same total in both. It is `0` when both tables are empty.

## Notes
- Add up all the rows of a key before you compare. Compare totals, not single rows.
- A key that appears in only one table never counts, even if its total is `0`.
- Keys are matched by their value, not by the row position.
- A key whose rows add up to `0` in both tables counts, because it appears in both and the totals are equal.

## Examples
- `matching_totals([[1, 5], [2, 3]], [[1, 4], [1, 1], [3, 9]])` returns `1` — key `1` totals `5` in the first table and `4 + 1 = 5` in the second, so it matches. Key `2` is only in the first table and key `3` is only in the second.
- `matching_totals([[4, 2]], [[4, 2], [4, 0]])` returns `1` — key `4` totals `2` in the first table and `2 + 0 = 2` in the second.
- `matching_totals([[7, 1]], [[8, 1]])` returns `0` — the first table has key `7` and the second has key `8`, so no key is in both.

## Constraints
- `0 <= len(entries_a) <= 20` and `0 <= len(entries_b) <= 20`, and every row has exactly `2` numbers
- `0 <= key <= 50` and `0 <= amount <= 50`
