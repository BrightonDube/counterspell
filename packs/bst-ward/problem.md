# The Bough Order Ward

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The subtree of a node is that node's children, their children, and so on down.

A binary tree is a valid binary search tree when, for every node, every number in its left subtree is smaller than the node's number, and every number in its right subtree is larger. Write `bst_check(vals, left, right)`. Return `1` if the tree is a valid binary search tree and `0` if it is not.

The tree is given as three lists. Node `0` is the root, the top node.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. `-999 <= vals[i] <= 999`. It may be empty.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child. `-1 <= left[i] <= 39`.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child. `-1 <= right[i] <= 39`.

Each of the three lists has at most `40` items.

## Output
`1` if the tree is a valid binary search tree, otherwise `0`. An empty tree (`vals` is empty) is valid, so it returns `1`.

## Notes
- Only nodes you can reach from node `0` belong to the tree. Other positions in the lists are ignored.
- A child index that is not in `0` to `len(vals) - 1` means "no child". If `left` or `right` is shorter than `vals`, the nodes past its end have no child on that side.
- Compare each number with every node above it, not only with its parent.
- "Smaller" and "larger" are strict. A valid tree never repeats a number.
- In a tidy test the three lists have the same length, and following child links from node `0` never reaches the same node twice. Some tests are not tidy: a node can be reached by two routes, or the links can loop back. For those the answer comes from this exact method. Start at node `0` with a lower limit of minus infinity and an upper limit of plus infinity. For each node reached, answer `0` if its number is not strictly between the current lower limit and the current upper limit. Then go to its left child with the upper limit set to this node's number, and to its right child with the lower limit set to this node's number. A node reached again with the same two limits is not checked again. Taking one node and its limits from the list of work to do counts as one step. The method stops after `4 * len(vals) + 9` steps, and the answer is `1` if no check failed.

## Examples
- `bst_check([5, 3, 7], [1, -1, -1], [2, -1, -1])` returns `1` — the root `5` has left child `3` and right child `7`. `3` is smaller than `5` and `7` is larger.
- `bst_check([5, 3, 2], [1, -1, -1], [2, -1, -1])` returns `0` — node `2` is the right child of `5`, but its number `2` is smaller than `5`.
- `bst_check([], [], [])` returns `1` — an empty tree is valid.

## Constraints
- `0 <= len(vals) <= 40`, `0 <= len(left) <= 40` and `0 <= len(right) <= 40`
- `-999 <= vals[i] <= 999`
- `-1 <= left[i] <= 39` and `-1 <= right[i] <= 39`
