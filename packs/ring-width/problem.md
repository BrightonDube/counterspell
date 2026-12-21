# The Ring Width

## Task
A binary tree is stored in three lists. Cell `i` holds a number `vals[i]`, and `left[i]` and `right[i]` give the cells of its left child and right child. A value of `-1` means there is no child there. The root of the tree is cell `0`.

The tree is split into levels. Level `0` is the root. Level `1` is its children. Level `2` is the children of those, and so on. The width of a level is how many nodes it has.

Write `widest_ring(vals, left, right)`. Return the width of the widest level, which is the greatest number of nodes on one level.

## Input
- `vals` (list of integers): the number in each cell. It may be empty. At most `40` values, each from `-999` to `999`.
- `left` (list of integers): the left child of each cell. At most `40` values, each from `-1` to `39`.
- `right` (list of integers): the right child of each cell. At most `40` values, each from `-1` to `39`.

## Output
An integer: the number of nodes on the level that has the most nodes. It is `0` when `vals` is empty, and `1` when the tree is only the root.

## Notes
- Only cells that you reach from the root are part of the tree. Other cells are ignored.
- A child index of `-1`, or one that is not a position in `vals` (`0` to `len(vals) - 1`), means there is no child.
- If `left` or `right` is shorter than `vals`, a cell with no entry has no child there.
- A cell that is reached by more than one link is counted once, on the first (nearest) level where you reach it. This also means a link that points back up the tree adds nothing new.

## Examples
- `widest_ring([5, 3, 7, 2, 4, 6, 8], [1, 3, 5, -1, -1, -1, -1], [2, 4, 6, -1, -1, -1, -1])` returns `4` — level `0` has 1 node, level `1` has 2 nodes and level `2` has 4 nodes. The widest level has 4 nodes.
- `widest_ring([1, 2, 3, 4], [1, 2, 3, -1], [-1, -1, -1, -1])` returns `1` — each node has only a left child, so every level has exactly 1 node.
- `widest_ring([], [], [])` returns `0` — there are no cells, so there are no levels.

## Constraints
- `0 <= len(vals) <= 40`, `0 <= len(left) <= 40` and `0 <= len(right) <= 40`
- `-999 <= vals[i] <= 999`
- `-1 <= left[i] <= 39` and `-1 <= right[i] <= 39`
