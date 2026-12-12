# The Tail Mark

## Task
Write `tail_mark(marks, nxt)`. The lists describe a chain of cells. Start at cell `0` and follow the links until you reach `-1`. The last cell on the walk is the tail. Return the mark of the tail.

## Input
- `marks` (list of integers): `marks[i]` is the number on cell `i`.
- `nxt` (list of integers): `nxt[i]` is the cell that comes after cell `i`, or `-1` if there is no next cell.

## Output
Return the mark of the tail cell. Return `-1` if the lists are empty.

## Notes
- `marks` and `nxt` always have the same length.
- The walk is the list of cells you visit, in order. If the lists are empty there are no cells and no walk. Otherwise it starts at cell `0` and always reaches `-1`. It never loops.
- A link is a value in `nxt`. A chain can have only one cell. Then cell `0` is the tail.
- Every cell in the lists is on the walk.
- The walk may visit the cells in a different order from their indexes.

## Examples
- `tail_mark([5, 7, 9], [1, 2, -1])` returns `9`. The walk is `0, 1, 2`, and cell `2` is the tail.
- `tail_mark([], [])` returns `-1`. There are no cells.
- `tail_mark([4, 8, 6], [2, -1, 1])` returns `8`. The walk is `0, 2, 1`, so the tail is cell `1`, and its mark is `8`.

## Constraints
- `0 <= len(marks) = len(nxt) <= 40`
- `0 <= marks[i] <= 99`
- Every value in `nxt` is `-1` or the index of a cell.
