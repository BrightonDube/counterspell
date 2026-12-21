# The Tally Frames

## Task
A confusion matrix is a table that compares what a model predicted with what was true. The cells on its diagonal (the cells `m[0][0]`, `m[1][1]`, `m[2][2]`, and so on) count the correct predictions.

Write `tally_frames(m)`. Return the sum of the diagonal cells.

## Input
- `m` (list of lists of integers): the table, given as a list of rows. `m[i][j]` is the cell in row `i` and column `j`. `0 <= m[i][j] <= 40`.

The table has `0` to `4` rows and `0` to `4` columns. Every row has the same number of columns.

## Output
An integer: `m[0][0] + m[1][1] + m[2][2] + ...`, using every `m[i][i]` where both row `i` and column `i` exist. It is `0` when the table is empty.

## Notes
- The table does not have to be square. If it has more rows than columns, the extra rows add nothing. If it has more columns than rows, the extra columns add nothing.
- A table with no rows, or with rows that have no cells, gives `0`.

## Examples
- `tally_frames([[7, 2], [1, 9]])` returns `16` — the diagonal cells are `7` and `9`, and `7 + 9 = 16`.
- `tally_frames([[0, 0], [0, 0]])` returns `0` — every cell is `0`.
- `tally_frames([[5]])` returns `5` — the only cell is on the diagonal.

## Constraints
- `0 <= len(m) <= 4` (rows) and `0 <= len(m[i]) <= 4` (columns), with the same number of columns in every row
- `0 <= m[i][j] <= 40`
