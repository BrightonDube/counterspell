# The Lone Branches

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The root is the top node.

Write `single_children(vals, left, right)`. Return how many nodes have exactly one child. The tree is given as three lists, and node `0` is the root.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. It may be empty.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child.

The three lists always have the same length. They always describe one binary tree, and node `0` is the root.

## Output
An integer: the number of nodes that have exactly one child. It is `0` if no node has exactly one child, and `0` for an empty tree.

## Notes
- A node has exactly one child when one of its two child slots holds a node and the other holds `-1`. The child can be on the left or on the right.
- The numbers in `vals` do not change the answer.

## Examples
- `single_children([5, 3, 7], [1, -1, -1], [2, -1, -1])` returns `0`. The root has two children, and the other nodes have none.
- `single_children([4, 2], [1, -1], [-1, -1])` returns `1`. The root has only a left child.
- `single_children([], [], [])` returns `0`. There are no nodes.

## Constraints
- `0 <= len(vals) = len(left) = len(right) <= 40`
- `-999 <= vals[i] <= 999`
- Each value in `left` and `right` is `-1` or the index of a node.
