# The Leaf Lanterns

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The root is the top node. A leaf is a node that has no children at all. Both its left child and its right child are `-1`.

Write `count_leaves(vals, left, right)`. Return how many leaves the tree has. The tree is given as three lists, and node `0` is the root.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. It may be empty.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child.

The three lists always have the same length. They always describe one binary tree, and node `0` is the root.

## Output
An integer: the number of leaves in the tree. An empty tree (`vals` is empty) has `0` leaves. A tree with only the root has `1` leaf.

## Notes
- The numbers in `vals` do not change the answer.

## Examples
- `count_leaves([5, 3, 7], [1, -1, -1], [2, -1, -1])` returns `2`. Node `0` has two children. Nodes `1` and `2` have none, so they are the leaves.
- `count_leaves([], [], [])` returns `0`. There are no nodes.
- `count_leaves([9, 8, 7, 1], [1, -1, -1, -1], [2, 3, -1, -1])` returns `2`. Node `0` links to nodes `1` and `2`, and node `1` links to node `3`. Nodes `2` and `3` have no children, so they are the leaves. Node `1` is not a leaf, because it has a child.

## Constraints
- `0 <= len(vals) = len(left) = len(right) <= 40`
- `-999 <= vals[i] <= 999`
- Each value in `left` and `right` is `-1` or the index of a node.
