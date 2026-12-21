# The Lit Order

## Task
A chain is stored as two lists. Cell `i` holds the number `marks[i]` and a link `nxt[i]`. The link is the index of the next cell, or `-1` if cell `i` is the last one.

To read a chain, start at cell `0`, write down its number, then follow its link to the next cell. Repeat until the chain ends. Write `lit_order(marks, nxt)` and return the numbers you wrote down, in the order you visited them.

## Input
- `marks` (list of integers): the numbers of the cells. `0 <= marks[i] <= 99`. It may be empty. At most `40` items.
- `nxt` (list of integers): the links of the cells. `-1 <= nxt[i] <= 39`. It may be empty. At most `40` items.

## Output
A list of integers: the numbers of the cells, in the order the walk visits them. It is empty when the chain has no cells.

## Notes
- The walk starts at cell `0`. If `nxt` is empty, there are no cells and the result is empty.
- A cell number `k` is on the chain only when `0 <= k` and `k < len(nxt)`. When the walk reaches a number that is not on the chain, such as `-1`, it stops.
- Cells that the walk never reaches are ignored. The result is not in index order. It is in the order of the walk.
- If a cell is on the chain but `k >= len(marks)`, the cell has no number. Add nothing for it, but keep following its link.
- If the links loop back, stop after you have visited `len(nxt) + 1` cells, counting each visit. This stops a loop from going on forever.
- Equal numbers are all kept.

## Examples
- `lit_order([5, 7, 9], [1, 2, -1])` returns `[5, 7, 9]` — the walk goes from cell `0` to cell `1` to cell `2`, which ends the chain.
- `lit_order([], [])` returns `[]` — there are no cells.
- `lit_order([9, 4, 2], [2, -1, 1])` returns `[9, 2, 4]` — the walk goes from cell `0` to cell `2` to cell `1`, so the numbers come out as `9`, `2`, `4`.

## Constraints
- `0 <= len(marks) <= 40` and `0 <= len(nxt) <= 40`
- `0 <= marks[i] <= 99`
- `-1 <= nxt[i] <= 39`
