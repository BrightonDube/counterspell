# The Reorder Embers

## Task
You are given a chain of cells stored in two lists. Cell `i` has a number `marks[i]` and a link `nxt[i]`. The link says which cell comes next. Start at cell `0` and follow the links. Write down the number of each cell you visit, in the order you visit them.

Then split those numbers into a front part and a back part. Reverse the back part. Return a new list that takes one number from the front part, then one from the reversed back part, then the next from the front part, and so on.

Write `reorder_embers(marks, nxt)`.

## Input
- `marks` (list of integers): the number stored in each cell. It may be empty. At most `40` values, each from `0` to `99`.
- `nxt` (list of integers): the link of each cell. It may be empty. At most `40` values, each from `-1` to `39`. A link of `-1` means the chain ends there.

## Output
A list of integers: the interleaved numbers. It is empty when the walk visits no numbers.

## Notes
- The front part is the first half of the walked numbers. If there is an odd amount of numbers, the front part gets the extra one (the middle one). The back part is the rest.
- Take numbers in this order: front `0`, back `0`, front `1`, back `1`, and so on. If the front part has one more number than the back part, the last number of the front part comes last.
- Only cells that the walk from cell `0` reaches are used. Other cells in the lists are ignored.
- Stop when the next index is `-1` or is not a position in `nxt` (`0` to `len(nxt) - 1`).
- If the links loop back, stop after you have visited `len(nxt) + 1` cells. A cell can be visited more than once before that, and each visit adds its number.
- If `marks` is shorter than `nxt`, a cell that has no number adds nothing to the list, but the walk still follows its link.
- If `nxt` is empty, nothing is walked and the answer is `[]`.

## Examples
- `reorder_embers([1, 2, 3, 4], [1, 2, 3, -1])` returns `[1, 4, 2, 3]` — the walk gives `1, 2, 3, 4`. The front part is `1, 2` and the back part is `3, 4`, reversed to `4, 3`. Taking one from each in turn gives `1, 4, 2, 3`.
- `reorder_embers([5], [-1])` returns `[5]` — there is one number. It is the front part, and the back part is empty.
- `reorder_embers([], [])` returns `[]` — there are no cells to walk.

## Constraints
- `0 <= len(marks) <= 40` and `0 <= len(nxt) <= 40`
- `0 <= marks[i] <= 99`
- `-1 <= nxt[i] <= 39`
