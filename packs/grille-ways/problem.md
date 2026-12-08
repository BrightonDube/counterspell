# The Grille Ways

## Task
A grid has `rows` rows and `cols` columns of cells. You start in the top-left cell and want to reach the bottom-right cell. Each move goes one cell down or one cell right. Write `grille_ways(rows, cols)` and return how many different routes there are.

## Input
- `rows` (integer): the number of rows. `0 <= rows <= 10`.
- `cols` (integer): the number of columns. `0 <= cols <= 10`.

## Output
An integer: the number of different routes from the top-left cell to the bottom-right cell. It is `0` when the grid has no cells.

## Notes
- Two routes are different when their lists of moves are different.
- `rows` and `cols` count cells, not moves. A grid of one cell needs no moves, and it has one route.
- If `rows` or `cols` is `0`, the grid has no cells and no route.

## Examples
- `grille_ways(1, 1)` returns `1`. The start is also the end, so there is one route with no moves.
- `grille_ways(2, 2)` returns `2`. The routes are right then down, and down then right.
- `grille_ways(3, 3)` returns `6`. Each route has two moves right and two moves down, in some order, and there are `6` such orders.

## Constraints
- `0 <= rows, cols <= 10`
