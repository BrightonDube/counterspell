# The Shared Link

## Task
Write `shared_link(nxt, ha, hb)`. Two walks use the same list `nxt`. The a-walk starts at cell `ha`, and the b-walk starts at cell `hb`. Each walk follows the links until it reaches `-1`. Return the first cell on the b-walk that is also on the a-walk. If the two walks have no cell in common, return `-1`.

## Input
- `nxt` (list of integers): `nxt[i]` is the cell that comes after cell `i`, or `-1` if there is no next cell.
- `ha` (integer): the cell where the a-walk starts.
- `hb` (integer): the cell where the b-walk starts.

## Output
Return the index of the first cell on the b-walk that the a-walk also visits. Return `-1` if there is none.

## Notes
- A walk includes the cell it starts on. `-1` only marks the end of a walk. It is not a cell.
- `ha` and `hb` are always cells in the list. They may be the same cell.
- Both walks always reach `-1`. Neither walk loops.
- Every cell in the list is on at least one of the two walks.
- The two walks may join and share their last cells.

## Examples
- `shared_link([1, 3, 4, -1, 3], 0, 2)` returns `3`. The a-walk visits `0, 1, 3`. The b-walk visits `2, 4, 3`. Cell `3` is the first cell of the b-walk that is also on the a-walk.
- `shared_link([1, -1, 3, -1], 0, 2)` returns `-1`. The a-walk visits `0, 1` and the b-walk visits `2, 3`, so they share no cell.
- `shared_link([-1], 0, 0)` returns `0`. Both walks start at cell `0`, which is on both walks.

## Constraints
- `1 <= len(nxt) <= 40`
- Every value in `nxt` is `-1` or the index of a cell.
- `0 <= ha, hb < len(nxt)`
