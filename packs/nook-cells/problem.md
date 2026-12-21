# The Nook Cells

## Task
You start in the top-left cell of a grid and want to reach the bottom-right cell. Each move goes one cell right or one cell down. An open cell is `1`; a blocked cell is `0`. You may enter at most one blocked cell during the whole route. The start and finish must both be open. Write `nook_ways(grid)` and return the number of possible routes.

## Input
- `grid` (list of lists of integers): a rectangular grid with 1 to 6 rows and 1 to 6 columns. Each cell is `0` or `1`.

## Output
An integer: the number of different routes that end at the finish. Return `0` if the start or finish is blocked or no route fits the rule.

## Notes
- A route that never enters a blocked cell still counts. You do not need to use the allowance.
- After you enter a blocked cell, every later cell must be open.
- Two routes are different if they use a different sequence of moves.
- A grid with one open cell has one route: no moves.

## Examples
- `nook_ways([[1,1,1],[1,0,1],[1,1,1]])` returns `6`. Two routes avoid the centre and four pass through it. All six are allowed.
- `nook_ways([[1,0,0,1]])` returns `0`. The only sequence of moves would enter two blocked cells.
- `nook_ways([[1,1],[1,0]])` returns `0`. The finish is blocked, so the allowance cannot make it reachable.

## Constraints
- `1 <= rows, cols <= 6`; the rows all have the same length.
- Every cell is `0` or `1`.
