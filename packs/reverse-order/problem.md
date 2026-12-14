# The Reversed Order

## Task
You are given a chain of cells stored in two lists. Cell `i` has a number `marks[i]` and a link `nxt[i]`. The link says which cell comes next. Start at cell `0` and follow the links. Write down the number of each cell you visit, in the order you visit them. Return those numbers in reverse order, so the last cell you visit comes first.

Write `reverse_order(marks, nxt)`.

## Input
- `marks` (list of integers): the number stored in each cell. It may be empty. At most `40` values, each from `0` to `99`.
- `nxt` (list of integers): the link of each cell. It may be empty. At most `40` values, each from `-1` to `39`. A link of `-1` means the chain ends there.

## Output
A list of integers: the numbers of the visited cells, last visited first. It is empty when the walk visits no numbers.

## Notes
- Only cells that the walk from cell `0` reaches are used. Other cells in the lists are ignored.
- The last cell you visit is not always the last cell in the list. Follow the links to find it.
- Stop when the next index is `-1` or is not a position in `nxt` (`0` to `len(nxt) - 1`).
- If the links loop back, stop after you have visited `len(nxt) + 1` cells. A cell can be visited more than once before that, and each visit adds its number.
- If `marks` is shorter than `nxt`, a cell that has no number adds nothing to the list, but the walk still follows its link.
- If `nxt` is empty, nothing is walked and the answer is `[]`.

## Examples
- `reverse_order([5, 7, 9], [1, 2, -1])` returns `[9, 7, 5]` — the walk visits cells `0`, `1`, `2` and reads `5, 7, 9`. Reversed, that is `9, 7, 5`.
- `reverse_order([], [])` returns `[]` — there are no cells to walk.
- `reverse_order([9, 4, 2], [2, -1, 1])` returns `[4, 2, 9]` — the walk visits cells `0`, `2`, `1` and reads `9, 2, 4`. Reversed, that is `4, 2, 9`.

## Constraints
- `0 <= len(marks) <= 40` and `0 <= len(nxt) <= 40`
- `0 <= marks[i] <= 99`
- `-1 <= nxt[i] <= 39`
