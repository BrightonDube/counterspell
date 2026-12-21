# The Grille Toll

## Task
You are given a grid. Each cell is `0` (open) or `1` (blocked). You start in the top-left cell and want to reach the bottom-right cell. On each move you may go one cell down or one cell right. You may only stand on open cells.

Write `toll_grid(grid)`. Return the smallest number of cells you stand on along a path from the top-left cell to the bottom-right cell, counting both of those cells. If there is no such path, return `-1`.

## Input
- `grid` (list of lists of integers): the rows of the grid, from top to bottom. Every row has the same number of cells. There is at least `1` row and at most `6` rows, and each row has at least `1` and at most `6` cells. Each cell is `0` (open) or `1` (blocked).

## Output
An integer: the smallest number of cells on a valid path, counting the start and the end cell. It is `-1` when no valid path exists.

## Notes
- You can only move down or right. You can never move up or left.
- The start cell and the end cell must also be open. If either is blocked, the answer is `-1`.
- A grid with one open cell has a path of `1` cell.
- The answer counts cells, not moves. A path with `3` cells has `2` moves.

## Examples
- `toll_grid([[0]])` returns `1` — the start is the end, and it is open, so the path is one cell.
- `toll_grid([[0, 0], [0, 0]])` returns `3` — go right then down, standing on `3` cells.
- `toll_grid([[0, 1], [1, 0]])` returns `-1` — the cells to the right of and below the start are both blocked, so you cannot move.

## Constraints
- `1 <= len(grid) <= 6`, and every row has between `1` and `6` cells
- Each cell of `grid` is `0` or `1`.
