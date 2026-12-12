# The Loop Flag

## Task
Write `loop_flag(nxt)`. The list `nxt` describes a chain of cells. Start at cell `0` and keep following the links. Return `1` if the walk never stops because it comes back to a cell it has already visited. Return `0` if the walk reaches `-1`.

## Input
- `nxt` (list of integers): `nxt[i]` is the cell that comes after cell `i`, or `-1` if there is no next cell.

## Output
Return `1` if the walk has a loop, or `0` if the walk reaches `-1`. An empty list returns `0`.

## Notes
- The walk always starts at cell `0`.
- Every cell in the list is on the walk from cell `0`.
- The walk either reaches `-1` or comes back to a cell it has already visited.

## Examples
- `loop_flag([1, 2, 0])` returns `1`. The walk goes `0, 1, 2, 0, ...` and never stops.
- `loop_flag([1, 2, -1])` returns `0`. The walk goes `0, 1, 2` and then stops.
- `loop_flag([])` returns `0`. There are no cells, so there is nothing to walk.

## Constraints
- `0 <= len(nxt) <= 40`
- Every value in `nxt` is `-1` or the index of a cell.
