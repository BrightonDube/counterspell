# The Nth From The Tail

## Task
Write `nth_tail(marks, nxt, n)`. The lists describe a chain of cells. Start at cell `0` and follow the links until you reach `-1`. The last cell on the walk is the tail. Return the mark of the cell that is `n` places before the tail. `n = 0` means the tail itself, and `n = 1` means the cell just before it.

## Input
- `marks` (list of integers): `marks[i]` is the number on cell `i`.
- `nxt` (list of integers): `nxt[i]` is the cell that comes after cell `i`, or `-1` if there is no next cell.
- `n` (integer): how many places before the tail to look.

## Output
Return the mark of the cell `n` places before the tail. Return `-1` if the chain has fewer than `n + 1` cells, or if the lists are empty.

## Notes
- `marks` and `nxt` always have the same length.
- If the lists are empty there are no cells and no walk. Otherwise the walk starts at cell `0` and always reaches `-1`. It never loops.
- Every cell in the lists is on the walk.
- The walk may visit the cells in a different order from their indexes.

## Examples
- `nth_tail([5, 7, 9], [1, 2, -1], 0)` returns `9`. The walk is `0, 1, 2`, and cell `2` is the tail.
- `nth_tail([5, 7, 9], [1, 2, -1], 2)` returns `5`. Two places before the tail is cell `0`, and its mark is `5`.
- `nth_tail([5, 7, 9], [1, 2, -1], 3)` returns `-1`. The chain has only 3 cells, so there is no cell 3 places before the tail.

## Constraints
- `0 <= len(marks) = len(nxt) <= 40`
- `0 <= marks[i] <= 99`
- Every value in `nxt` is `-1` or the index of a cell.
- `0 <= n <= 40`
