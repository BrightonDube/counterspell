# The Mirror Bough

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The root is the top node. A tree is a mirror when its left side is the mirror image of its right side. That means the left child of the root and the right child of the root hold the same number, the left child of the first has the same number as the right child of the second, and so on all the way down. Where one side has a child, the other side must have one too.

Write `mirror_check(vals, left, right)`. Return `1` if the tree is a mirror and `0` if it is not. The tree is given as three lists, and node `0` is the root.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. `-999 <= vals[i] <= 999`. It may be empty. At most `40` items.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child. `-1 <= left[i] <= 39`. At most `40` items.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child. `-1 <= right[i] <= 39`. At most `40` items.

## Output
`1` if the tree is a mirror, otherwise `0`. An empty tree (`vals` is empty) is a mirror, so it returns `1`. A tree with only the root is a mirror too.

## Notes
- Only nodes you can reach from node `0` belong to the tree. The other positions in the lists are ignored.
- A child index that is not in `0` to `len(vals) - 1` means "no child".
- If `left` or `right` is shorter than `vals`, a node past the end of that list has no child on that side.
- Only the numbers and the shape matter. The root's own number is not compared with anything.
- The exact method, which also covers lists that do not form a proper tree:
  1. If `vals` is empty, return `1`.
  2. Keep a to-do list of pairs of nodes. Start it with one pair: the left child of node `0` and the right child of node `0`. Either one may be "no child".
  3. Take the last pair `(a, b)` off the to-do list. This counts as one step. If you have already handled the same pair, skip it.
  4. If both `a` and `b` are "no child", this pair is fine. Go to the next pair.
  5. If only one of them is "no child", or the numbers `vals[a]` and `vals[b]` are different, return `0`.
  6. Otherwise add two pairs to the end of the to-do list: first (left child of `a`, right child of `b`), then (right child of `a`, left child of `b`).
  7. When the to-do list is empty, return `1`. Also return `1` after `8 * len(vals) + 17` steps. This stops links that loop back.

## Examples
- `mirror_check([4, 2, 2, 1, 3, 3, 1], [1, 3, 5, -1, -1, -1, -1], [2, 4, 6, -1, -1, -1, -1])` returns `1` — the root's children both hold `2`. Their children are `1, 3` on the left and `3, 1` on the right, which are mirror images.
- `mirror_check([4, 2, 3], [1, -1, -1], [2, -1, -1])` returns `0` — the root's children hold `2` and `3`, which are different.
- `mirror_check([], [], [])` returns `1` — an empty tree is a mirror.

## Constraints
- `0 <= len(vals) <= 40`, `0 <= len(left) <= 40` and `0 <= len(right) <= 40`
- `-999 <= vals[i] <= 999`
- `-1 <= left[i] <= 39` and `-1 <= right[i] <= 39`
