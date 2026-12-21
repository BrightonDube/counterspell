# The Chain Length

## Task
A chain is stored as a list of links. Cell `i` of the list says which cell comes next: `nxt[i]` is the index of the next cell, or `-1` if cell `i` is the last one.

Start at cell `0`. Follow the links one by one. Write `chain_length(nxt)` and return how many cells you visit.

## Input
- `nxt` (list of integers): `nxt[i]` is the index of the cell after cell `i`, or `-1` if there is none. `-1 <= nxt[i] <= 39`. It may be empty. At most `40` items.

## Output
An integer: the number of cells you visit, counting cell `0`. It is `0` when `nxt` is empty.

## Notes
- Only cells that the walk from cell `0` reaches are counted. Other cells in the list are ignored.
- Stop when the next index is `-1` or is not a position in the list (`0` to `len(nxt) - 1`).
- If the links loop back, stop after you have counted `len(nxt) + 1` cells. This stops a loop from going on forever.

## Examples
- `chain_length([1, 2, -1])` returns `3` — the walk visits cell `0`, then cell `1`, then cell `2`. Cell `2` has the link `-1`, so the chain ends.
- `chain_length([])` returns `0` — there are no cells.
- `chain_length([1, -1, 0])` returns `2` — the walk visits cell `0` and cell `1`, which ends the chain. Cell `2` is never reached, so it is not counted.

## Constraints
- `0 <= len(nxt) <= 40`
- `-1 <= nxt[i] <= 39`
