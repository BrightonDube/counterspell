# The Shelf Toll

## Task
You are given a grid of numbers. You start in the top-left cell and finish in the bottom-right cell. Each step moves one cell down or one cell right. You add up the number in every cell you stand on, including the first cell and the last cell.

Write `shelf_max(grid)`. Return the largest total that any path from the top-left cell to the bottom-right cell can reach.

## Input
- `grid` (list of rows, each row a list of integers): the number in each cell. It has at least `1` row and at most `6` rows. Every row has the same length, at least `1` and at most `6`. Each number is from `0` to `9`.

## Output
An integer: the largest total over all paths.

## Notes
- You can only move down or right. You cannot move up or left, and you cannot skip a cell.
- The first cell and the last cell are both counted.
- If the grid has only one cell, the path is just that cell, and the answer is its number.

## Examples
- `shelf_max([[5]])` returns `5` — the grid has one cell, so the path is only that cell.
- `shelf_max([[1, 9], [1, 1]])` returns `11` — going right and then down gives 1 + 9 + 1 = 11. Going down and then right gives 1 + 1 + 1 = 3.
- `shelf_max([[1, 3, 1], [1, 5, 1], [4, 2, 1]])` returns `12` — the best path is right, down, down, right: 1 + 3 + 5 + 2 + 1 = 12.

## Constraints
- `1 <= number of rows <= 6` and `1 <= number of columns <= 6`
- every row has the same length
- `0 <= grid[i][j] <= 9`
