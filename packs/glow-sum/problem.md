# The Glow Sum

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The root is the top node.

Write `tree_sum(vals, left, right)`. Return the sum of the numbers in all the nodes that you can reach from the root by following child links. The tree is given as three lists, and node `0` is the root.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. `-999 <= vals[i] <= 999`. It may be empty. At most `40` items.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child. `-1 <= left[i] <= 39`. At most `40` items.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child. `-1 <= right[i] <= 39`. At most `40` items.

## Output
An integer: the sum of the numbers of the nodes reachable from node `0`, counting the root. An empty tree (`vals` is empty) gives `0`. The sum can be negative.

## Notes
- Only nodes you can reach from node `0` are added. A node that no link leads to is ignored, even if it holds a number.
- A child index that is not in `0` to `len(vals) - 1` means "no child".
- If `left` or `right` is shorter than `vals`, a node past the end of that list has no child on that side.
- Add each node once. If two links lead to the same node, or the links loop back, that node's number is still added only once.

## Examples
- `tree_sum([5, 3, 7], [1, -1, -1], [2, -1, -1])` returns `15` — node `0` has children `1` and `2`. The sum is `5 + 3 + 7`.
- `tree_sum([], [], [])` returns `0` — there are no nodes.
- `tree_sum([4, 2, 6, 100], [1, -1, -1, -1], [2, -1, -1, -1])` returns `12` — node `3` holds `100`, but no link leads to it. Only `4 + 2 + 6` is added.

## Constraints
- `0 <= len(vals) <= 40`, `0 <= len(left) <= 40` and `0 <= len(right) <= 40`
- `-999 <= vals[i] <= 999`
- `-1 <= left[i] <= 39` and `-1 <= right[i] <= 39`
