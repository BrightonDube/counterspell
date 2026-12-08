# The Grille Paths

## Task
A grid has cells that are open (`1`) or blocked (`0`). You start in the top-left cell and want to reach the bottom-right cell. Each move goes one cell right or one cell down, and only onto an open cell. Write `path_count(grid)` and return how many different routes there are from the start to the end.

## Input
- `grid` (list of lists of integers): the rows of the grid. Every row has the same length. Each cell is `0` or `1`. There are 1 to 5 rows and 1 to 5 columns.

## Output
An integer: the number of different routes from the top-left cell to the bottom-right cell. It is `0` when there is no route.

## Notes
- Two routes are different when their lists of moves are different.
- The start and the end must both be open. If either one is blocked, the answer is `0`.
- You may not move left or up, and you may not leave the grid.
- If the grid is one open cell, the start and the end are the same cell. That is one route with no moves.

## Examples
- `path_count([[1, 1], [1, 1]])` returns `2` ΓÇö the routes are right then down, and down then right.
- `path_count([[1, 0], [1, 1]])` returns `1` ΓÇö the top-right cell is blocked, so the only route is down then right.
- `path_count([[0, 1], [1, 1]])` returns `0` ΓÇö the start cell is blocked.

## Constraints
- `1 <= rows, cols <= 5`
- Every cell is `0` or `1`.
