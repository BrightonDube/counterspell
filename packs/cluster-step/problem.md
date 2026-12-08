# The Cluster Step

## Task
You have points and centres on a number line. Every point belongs to the centre that is nearest to it. Before, each point already had a label: the position in `centroids` of the centre it belonged to.

Write `cluster_step(points, centroids, labels)`. Return how many points now belong to a different centre than their old label says.

## Input
- `points` (list of integers): the positions of the points. Each is from `-50` to `50`. It may be empty. At most `24` numbers.
- `centroids` (list of integers): the positions of the centres. Each is from `-50` to `50`. It may be empty. At most `8` numbers. A centre is named by its position in this list: `0` is the first, `1` is the second, and so on.
- `labels` (list of integers): the old label of each point, by position. Each is from `-1` to `7`. A label `-1` means the point had no centre yet. It may be empty. At most `24` numbers.

## Output
An integer: the number of points whose nearest centre is not the one named by their old label.

## Notes
- The distance between a point and a centre is the difference of their numbers, ignoring the sign. For example, the distance between `3` and `-2` is `5`.
- If two centres are equally near, the one that comes first in `centroids` (the smaller position in the list) wins.
- Point number `i` uses `labels[i]`. If `labels` has fewer numbers than `points`, the points without a label count as moved. Extra labels beyond the last point are ignored.
- A label `-1` never equals the position of a centre, so that point counts as moved. A label that is not a valid position in `centroids` also counts as moved.
- If `centroids` is empty, no point has a nearest centre, so every point counts as moved.

## Examples
- `cluster_step([0, 10, 20], [0, 20], [0, 0, 1])` returns `0` — point `0` is nearest to centre `0`, point `20` is nearest to centre `1`, and point `10` is `10` away from both, so the first centre wins. All three labels already match.
- `cluster_step([0, 10, 20], [0, 20], [1, 1, 1])` returns `2` — the nearest centres are `0`, `0` and `1`. The labels say `1`, `1` and `1`, so the first two points moved.
- `cluster_step([5], [5], [0])` returns `0` — the one point sits on the one centre, and its label is `0`.

## Constraints
- `0 <= len(points) <= 24`, `0 <= len(centroids) <= 8` and `0 <= len(labels) <= 24`
- Each number in `points` and `centroids` is from `-50` to `50`.
- Each number in `labels` is from `-1` to `7`.
