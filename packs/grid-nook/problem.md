# The Grid Nook

## Task
A grid is made of cells. A cell is open (`1`) or blocked (`0`). Two open cells are joined when they are next to each other, above, below, left or right. A nook is a group of open cells that are joined together. Write `nook_size(grid)` and return how many cells are in the nook that contains the top-left cell.

## Input
- `grid` (list of lists of integers): the rows of the grid. Every row has the same length. Each cell is `0` or `1`. There are 1 to 5 rows and 1 to 5 columns.

## Output
An integer: the number of cells in the nook that contains the top-left cell. It is `0` when the top-left cell is blocked.

## Notes
- Cells that touch only at a corner are not joined.
- Count each cell once.

## Examples
- `nook_size([[1, 1], [0, 1]])` returns `3` ΓÇö the top row is open and the bottom-right cell is open below it. The bottom-left cell is blocked and is not counted.
- `nook_size([[0, 1], [1, 1]])` returns `0` ΓÇö the top-left cell is blocked.
- `nook_size([[1]])` returns `1` ΓÇö the grid is one open cell.

## Constraints
- `1 <= rows, cols <= 5`
- Every cell is `0` or `1`.
