# The Shared Ancestor

## Task
Write `first_ancestor(vals, left, right, a, b)`. The first three lists describe a binary tree. Return the index of the lowest node that is above both node `a` and node `b`. This is the node furthest from the root that has both `a` and `b` below it. A node counts as above itself.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. These numbers do not change the answer.
- `left` (list of integers): `left[i]` is the index of the left child of node `i`, or `-1` if node `i` has no left child.
- `right` (list of integers): `right[i]` is the index of the right child of node `i`, or `-1` if node `i` has no right child.
- `a` (integer): the index of the first node.
- `b` (integer): the index of the second node.

## Output
Return the index of the lowest node that is above both `a` and `b`, as an integer.

## Notes
- The three lists always describe one binary tree. Node `0` is the root.
- `a` and `b` are always nodes of the tree. They can be the same node.
- A node counts as above itself. If `a` is above `b`, the answer is `a`.

## Examples
- `first_ancestor([5, 3, 7, 2, 4, 6, 8], [1, 3, 5, -1, -1, -1, -1], [2, 4, 6, -1, -1, -1, -1], 3, 4)` returns `1`. Nodes `3` and `4` are the two children of node `1`, so node `1` is the lowest node above both.
- `first_ancestor([5, 3, 7], [1, -1, -1], [2, -1, -1], 1, 2)` returns `0`. Node `1` is the left child and node `2` is the right child of the root, so only node `0` is above both.
- `first_ancestor([5, 3, 7, 2, 4, 6, 8], [1, 3, 5, -1, -1, -1, -1], [2, 4, 6, -1, -1, -1, -1], 5, 6)` returns `2`. Nodes `5` and `6` are the two children of node `2`, so node `2` is the lowest node above both.

## Constraints
- `1 <= len(vals) = len(left) = len(right) <= 40`
- `-999 <= vals[i] <= 999`
- Each value in `left` and `right` is `-1` or the index of a node.
- `0 <= a, b < len(vals)`
