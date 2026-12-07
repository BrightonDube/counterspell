# The Kindred Path

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. A leaf is a node with no children. A root-to-leaf path starts at the root (the top node) and follows child links down to a leaf. The sum of a path is the total of the numbers in all of its nodes, the root and the leaf included.

Write `ember_path(vals, left, right, target)`. Return `1` if at least one root-to-leaf path has a sum equal to `target`. Otherwise return `0`.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. `-999 <= vals[i] <= 999`. It may be empty.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child. `-1 <= left[i] <= 39`.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child. `-1 <= right[i] <= 39`.
- `target` (integer): the sum to look for. `-999 <= target <= 999`.

Node `0` is the root. Each of the three lists has at most 40 items.

## Output
`1` if some root-to-leaf path has a sum equal to `target`, otherwise `0`. An empty tree (`vals` is empty) returns `0`.

## Notes
- The three lists are meant to have the same length. If `left` or `right` is shorter than `vals`, the nodes past its end have no child on that side.
- A child index that is `-1`, or that is `len(vals)` or more, means no child.
- Only nodes you can reach from node `0` belong to the tree. Other positions in the lists are ignored.
- A path must end at a leaf. A node with only one child is not a leaf.

## Examples
- `ember_path([5, 4, 8, 11, 13, 4, 7, 2, 1], [1, 3, 5, -1, -1, -1, -1, -1, -1], [2, 4, 6, -1, -1, 7, 8, -1, -1], 22)` returns `1` — the path through nodes `0`, `1` and `4` has the numbers `5`, `4` and `13`, and `5 + 4 + 13 = 22`.
- `ember_path([5, 4, 8], [1, -1, -1], [2, -1, -1], 10)` returns `0` — the two paths sum to `9` and `13`, and neither is `10`.
- `ember_path([], [], [], 0)` returns `0` — an empty tree has no path.

## Constraints
- `0 <= len(vals) <= 40`, `0 <= len(left) <= 40` and `0 <= len(right) <= 40`
- `-999 <= vals[i] <= 999`
- `-1 <= left[i] <= 39` and `-1 <= right[i] <= 39`
- `-999 <= target <= 999`
- Following child links from node `0` never returns to a node already on the path.
