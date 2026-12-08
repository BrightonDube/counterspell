# The Ember Grid

## Task
You are given a grid of numbers. Each number is the cost of standing on that cell. You start in the top-left cell and want to reach the bottom-right cell. On each move you may go one cell down or one cell right.

Write `grid_min(grid)`. Return the smallest total cost of the cells on a path from the top-left cell to the bottom-right cell. Count the cost of both the start cell and the end cell.

## Input
- `grid` (list of lists of integers): the rows of the grid, from top to bottom. Every row has the same number of cells. There is at least `1` row and at most `6` rows, and each row has at least `1` and at most `6` cells. `0 <= grid[i][j] <= 9`.

## Output
An integer: the smallest total cost of a path from the top-left cell to the bottom-right cell, counting every cell on the path.

## Notes
- You can only move down or right. You can never move up or left.
- A path always includes the start cell and the end cell, so their costs are always paid.
- If the grid has one cell, the answer is the cost of that cell.

## Examples
- `grid_min([[5]])` returns `5` — the grid has one cell, which is both the start and the end.
- `grid_min([[1, 9], [1, 1]])` returns `3` — go down, then right: `1 + 1 + 1 = 3`. Going right first costs `1 + 9 + 1 = 11`.
- `grid_min([[1, 3, 1], [1, 5, 1], [4, 2, 1]])` returns `7` — go right, right, down, down: `1 + 3 + 1 + 1 + 1 = 7`.

## Constraints
- `1 <= len(grid) <= 6`, and every row has between `1` and `6` cells
- `0 <= grid[i][j] <= 9`
