# The Ember Diameter

## Task
Write `tree_diameter(vals, left, right)`. The three lists describe a binary tree. Return the diameter of the tree. The diameter is the number of edges on the longest path between any two nodes. The path does not have to go through the root.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. These numbers do not change the answer.
- `left` (list of integers): `left[i]` is the index of the left child of node `i`, or `-1` if node `i` has no left child.
- `right` (list of integers): `right[i]` is the index of the right child of node `i`, or `-1` if node `i` has no right child.

## Output
Return the number of edges on the longest path between any two nodes. Return `0` when the tree is empty or has only one node.

## Notes
- The three lists always describe one binary tree. A binary tree is a set of nodes where each node has at most one left child and at most one right child. When the lists are not empty, node `0` is the root.
- Every node except the root is the child of exactly one node.
- The three lists have the same length.
- A path moves along edges and never visits the same node twice. It can go down one side of a node and down the other, so it can turn at any node, not only the root.

## Examples
- `tree_diameter([1, 2, 3, 4, 5], [1, 3, -1, -1, -1], [2, 4, -1, -1, -1])` returns `3`. The longest path goes from node `3` up to node `1`, up to node `0`, then down to node `2`. That is 3 edges.
- `tree_diameter([1, 2, 3, 4], [1, 2, -1, -1], [-1, -1, 3, -1])` returns `3`. The nodes form one chain: `0`, `1`, `2`, `3`. The path from node `0` to node `3` has 3 edges.
- `tree_diameter([], [], [])` returns `0`. There are no nodes, so there are no edges.

## Constraints
- `0 <= len(vals) = len(left) = len(right) <= 40`
- `-999 <= vals[i] <= 999`
- Each value in `left` and `right` is `-1` or the index of a node.
