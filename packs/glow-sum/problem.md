# The Glow Sum

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The root is the top node.

Write `tree_sum(vals, left, right)`. Return the sum of the numbers in all the nodes of the tree. The tree is given as three lists, and node `0` is the root.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. It may be empty.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child.

The three lists always have the same length. They always describe one binary tree, and node `0` is the root.

## Output
An integer: the sum of the numbers of all the nodes, including the root. An empty tree (`vals` is empty) gives `0`. The sum can be negative.

## Examples
- `tree_sum([5, 3, 7], [1, -1, -1], [2, -1, -1])` returns `15`. Node `0` has children `1` and `2`. The sum is `5 + 3 + 7`.
- `tree_sum([], [], [])` returns `0`. There are no nodes.
- `tree_sum([4, 2, 6, 10], [1, 3, -1, -1], [2, -1, -1, -1])` returns `22`. Node `3` is the left child of node `1`, so its `10` is added too: `4 + 2 + 6 + 10`.

## Constraints
- `0 <= len(vals) = len(left) = len(right) <= 40`
- `-999 <= vals[i] <= 999`
- Each value in `left` and `right` is `-1` or the index of a node.
