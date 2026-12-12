# The Canopy Height

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The root is the top node. A leaf is a node with no children.

The height of a tree is the number of nodes on the longest path that starts at the root and goes down to a leaf. Write `tree_height(vals, left, right)` and return the height.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. It may be empty.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child.

The three lists always have the same length. They always describe one binary tree, and node `0` is the root.

## Output
An integer: the height of the tree, counted in nodes. An empty tree (`vals` is empty) has height `0`. A tree with only the root has height `1`.

## Notes
- Count nodes, not edges.
- The numbers in `vals` do not change the answer.

## Examples
- `tree_height([5, 3, 7], [1, -1, -1], [2, -1, -1])` returns `2`. The root has two leaf children, so the longest path has 2 nodes.
- `tree_height([], [], [])` returns `0`. There are no nodes.
- `tree_height([1, 2, 3], [1, 2, -1], [-1, -1, -1])` returns `3`. Node `0` has left child `1`, and node `1` has left child `2`, so the path has 3 nodes.

## Constraints
- `0 <= len(vals) = len(left) = len(right) <= 40`
- `-999 <= vals[i] <= 999`
- Each value in `left` and `right` is `-1` or the index of a node.
