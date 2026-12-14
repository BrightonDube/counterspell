# The Loop Entry

## Task
Write `loop_entry(nxt)`. The list `nxt` describes a chain of cells. Start at cell `0` and keep following the links. Return the index of the cell where the loop starts. This is the first cell the walk reaches for a second time. If the walk reaches `-1`, there is no loop, so return `-1`.

## Input
- `nxt` (list of integers): `nxt[i]` is the cell that comes after cell `i`, or `-1` if there is no next cell.

## Output
Return the index of the first cell the walk visits twice. Return `-1` if the walk reaches `-1` without visiting any cell twice, or if `nxt` is empty.

## Notes
- The walk always starts at cell `0`.
- Every cell in the list is on the walk from cell `0`.
- The walk either reaches `-1` or comes back to a cell it has already visited.

## Examples
- `loop_entry([1, 2, 0])` returns `0`. The walk goes `0, 1, 2, 0`, so cell `0` is the first cell visited twice.
- `loop_entry([1, 2, 3, 1])` returns `1`. The walk goes `0, 1, 2, 3, 1`, so the loop starts at cell `1`.
- `loop_entry([1, 2, -1])` returns `-1`. The walk goes `0, 1, 2` and then stops, so there is no loop.

## Constraints
- `0 <= len(nxt) <= 40`
- Every value in `nxt` is `-1` or the index of a cell.
