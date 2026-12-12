# The Mirror Bough

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The root is the top node, node `0`.

A tree is a mirror when its left side is the mirror image of its right side. Nodes are paired like this:
- The left child of the root is paired with the right child of the root.
- For any pair, the left child of the first node is paired with the right child of the second node.
- For any pair, the right child of the first node is paired with the left child of the second node.

The two nodes in every pair must hold the same number. If one node in a pair is missing, the other must be missing too.

Write `mirror_check(vals, left, right)`. Return `1` if the tree is a mirror and `0` if it is not. The tree is given as three lists.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. It may be empty.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child.

The three lists always have the same length. They always describe one binary tree, and node `0` is the root.

## Output
`1` if the tree is a mirror, otherwise `0`. An empty tree (`vals` is empty) is a mirror, so it returns `1`. A tree with only the root is a mirror too.

## Notes
- Only the numbers and the shape matter. The root's own number is not compared with anything.

## Examples
- `mirror_check([4, 2, 2, 1, 3, 3, 1], [1, 3, 5, -1, -1, -1, -1], [2, 4, 6, -1, -1, -1, -1])` returns `1`. The root's children both hold `2`. Their children are `1, 3` on the left and `3, 1` on the right, which are mirror images.
- `mirror_check([4, 2, 3], [1, -1, -1], [2, -1, -1])` returns `0`. The root's children hold `2` and `3`, which are different.
- `mirror_check([], [], [])` returns `1`. An empty tree is a mirror.

## Constraints
- `0 <= len(vals) = len(left) = len(right) <= 40`
- `-999 <= vals[i] <= 999`
- Each value in `left` and `right` is `-1` or the index of a node.
