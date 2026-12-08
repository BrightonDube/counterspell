# The Leaf Lanterns

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The root is the top node. A leaf is a node that has no children at all.

Write `count_leaves(vals, left, right)`. Return how many leaves the tree has. The tree is given as three lists, and node `0` is the root.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. `-999 <= vals[i] <= 999`. It may be empty. At most `40` items.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child. `-1 <= left[i] <= 39`. At most `40` items.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child. `-1 <= right[i] <= 39`. At most `40` items.

## Output
An integer: the number of leaves among the nodes that you can reach from node `0`. An empty tree (`vals` is empty) has `0` leaves. A tree with only the root has `1` leaf.

## Notes
- Only nodes you can reach from node `0` belong to the tree. A node that no link leads to is not counted, even if it has no children.
- A child index that is not in `0` to `len(vals) - 1` means "no child". A node whose only links are like that is a leaf.
- If `left` or `right` is shorter than `vals`, a node past the end of that list has no child on that side.
- Count each node once. If two links lead to the same node, or the links loop back, that node is still counted once.
- The numbers in `vals` do not change the answer.

## Examples
- `count_leaves([5, 3, 7], [1, -1, -1], [2, -1, -1])` returns `2` — node `0` has two children. Nodes `1` and `2` have none, so they are the leaves.
- `count_leaves([], [], [])` returns `0` — there are no nodes.
- `count_leaves([9, 8, 7, 1], [1, -1, -1, -1], [2, 3, -1, -1])` returns `2` — node `0` links to nodes `1` and `2`, and node `1` links to node `3`. Nodes `2` and `3` have no children, so they are the leaves. Node `1` is not a leaf, because it has a child.

## Constraints
- `0 <= len(vals) <= 40`, `0 <= len(left) <= 40` and `0 <= len(right) <= 40`
- `-999 <= vals[i] <= 999`
- `-1 <= left[i] <= 39` and `-1 <= right[i] <= 39`
