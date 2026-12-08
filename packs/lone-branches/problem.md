# The Lone Branches

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The root is the top node.

Write `single_children(vals, left, right)`. Return how many nodes have exactly one child. Count only nodes that you can reach from the root. The tree is given as three lists, and node `0` is the root.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. `-999 <= vals[i] <= 999`. It may be empty. At most `40` items.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child. `-1 <= left[i] <= 39`. At most `40` items.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child. `-1 <= right[i] <= 39`. At most `40` items.

## Output
An integer: the number of reachable nodes that have exactly one child. It is `0` if no node has exactly one child, and `0` for an empty tree.

## Notes
- A node has exactly one child when one of its two child slots holds a real node and the other does not. The child can be on the left or on the right.
- Only nodes you can reach from node `0` are counted. A node that no link leads to is ignored.
- A child index that is not in `0` to `len(vals) - 1` means "no child".
- If `left` or `right` is shorter than `vals`, a node past the end of that list has no child on that side.
- Count each node once. If two links lead to the same node, or the links loop back, that node is still counted once.
- The numbers in `vals` do not change the answer.

## Examples
- `single_children([5, 3, 7], [1, -1, -1], [2, -1, -1])` returns `0` — the root has two children, and the other nodes have none.
- `single_children([4, 2], [1, -1], [-1, -1])` returns `1` — the root has only a left child.
- `single_children([], [], [])` returns `0` — there are no nodes.

## Constraints
- `0 <= len(vals) <= 40`, `0 <= len(left) <= 40` and `0 <= len(right) <= 40`
- `-999 <= vals[i] <= 999`
- `-1 <= left[i] <= 39` and `-1 <= right[i] <= 39`
