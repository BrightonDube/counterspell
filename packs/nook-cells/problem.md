# The Nook Cells

## Task
A grid has cells that are open (`1`) or blocked (`0`). You start in the top-left cell and want to reach the bottom-right cell. Each move goes one cell right or one cell down, and only onto an open cell. Write `nook_ways(grid)` and return how many different routes there are.

## Input
- `grid` (list of lists of integers): the rows of the grid. Every row has the same length. Each cell is `0` or `1`. There are 1 to 6 rows and 1 to 6 columns.

## Output
An integer: the number of different routes from the top-left cell to the bottom-right cell. It is `0` when there is no route.

## Notes
- Two routes are different when their lists of moves are different.
- If the start or the end is blocked, there is no route.
- You may not move left or up, and you may not leave the grid.
- If the grid is one open cell, the start and the end are the same cell, and that is one route.

## Examples
- `nook_ways([[1]])` returns `1` ΓÇö the start is also the end, so there is one route with no moves.
- `nook_ways([[0]])` returns `0` ΓÇö the only cell is blocked.
- `nook_ways([[1, 1], [1, 1]])` returns `2` ΓÇö the routes are right then down, and down then right.

## Constraints
- `1 <= rows, cols <= 6`
- Every cell is `0` or `1`.
