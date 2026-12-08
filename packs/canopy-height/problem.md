# The Canopy Height

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The root is the top node. A leaf is a node with no children.

The height of a tree is the number of nodes on the longest path that starts at the root and goes down to a leaf. Write `tree_height(vals, left, right)` and return the height.

The tree is given as three lists. Node `0` is the root.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. `-999 <= vals[i] <= 999`. It may be empty. At most `40` items.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child. `-1 <= left[i] <= 39`. At most `40` items.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child. `-1 <= right[i] <= 39`. At most `40` items.

## Output
An integer: the height of the tree, counted in nodes. An empty tree (`vals` is empty) has height `0`. A tree with only the root has height `1`.

## Notes
- Count nodes, not edges.
- Only nodes you can reach from node `0` belong to the tree. The other positions in the lists are ignored.
- The numbers in `vals` do not change the answer.
- A child index that is not in `0` to `len(vals) - 1` means "no child".
- If `left` or `right` is shorter than `vals`, a node past the end of that list has no child on that side.
- If a node can be reached in more than one way, or the links loop back, use this method. Go down the tree depth-first, taking the right child before the left child. Visit each node only once. The depth of a node is its depth the first time you reach it. The root has depth `1`.

## Examples
- `tree_height([5, 3, 7], [1, -1, -1], [2, -1, -1])` returns `2` — the root has two leaf children, so the longest path has 2 nodes.
- `tree_height([], [], [])` returns `0` — there are no nodes.
- `tree_height([1, 2, 3], [1, 2, -1], [-1, -1, -1])` returns `3` — node `0` has left child `1`, and node `1` has left child `2`. The path has 3 nodes.

## Constraints
- `0 <= len(vals) <= 40`, `0 <= len(left) <= 40` and `0 <= len(right) <= 40`
- `-999 <= vals[i] <= 999`
- `-1 <= left[i] <= 39` and `-1 <= right[i] <= 39`
