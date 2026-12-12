# The Diagonal Total

## Task
Write `diagonal_total(grid)`. The diagonal of a grid is the line of cells that starts at the top-left corner and goes down and to the right. A cell is on the diagonal when its row number and its column number are equal. Return the sum of the numbers in those cells.

## Input
- `grid` (list of lists of integers): the rows of the grid, from top to bottom. Every row has the same number of cells. Row numbers and column numbers start at `0`.

## Output
Return the diagonal sum as an integer. If the grid has no rows, or no columns, the sum is `0`.

## Notes
- The grid does not have to be square. The diagonal stops at the shorter side: it has as many cells as the smaller of the number of rows and the number of columns.
- Cells can be negative, so the sum can be negative.

## Examples
- `diagonal_total([[1, 2], [3, 4]])` returns `5`. The diagonal cells are the `1` in row `0` and the `4` in row `1`, and `1 + 4 = 5`.
- `diagonal_total([[5, 1, 1], [1, -2, 1]])` returns `3`. The grid has 2 rows and 3 columns, so the diagonal has 2 cells: the `5` and the `-2`.

## Constraints
- `0 <= number of rows <= 6`
- `0 <= number of columns <= 6`
- `-9 <= grid[r][c] <= 9`
