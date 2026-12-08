# The Collinear Marks

## Task
You are given a list of points on a flat grid. Each point is a pair `[x, y]`. Draw the straight line that goes through the first point and the second point. The line goes on forever in both directions.

Write `collinear_marks(points)`. Return how many points in the list lie exactly on that line. If there are fewer than two points, or the first two points are the same point, there is no line, so return `-1`.

## Input
- `points` (list of pairs of integers): each item is `[x, y]` with `-50 <= x <= 50` and `-50 <= y <= 50`. It may be empty. At most `30` items.

## Output
An integer: the number of points on the line, counting the first two points. It is `-1` when there is no line.

## Notes
- The first two points are on their own line, so they are always counted when a line exists.
- The line is not just the part between the first two points. A point beyond them on the same line is counted.
- The same point can appear more than once. Count each entry in the list separately.
- A line can go straight up, straight across or at any angle.

## Examples
- `collinear_marks([[0, 0], [1, 1], [2, 2], [0, 1]])` returns `3` — the line through `[0, 0]` and `[1, 1]` also passes through `[2, 2]`, but not through `[0, 1]`.
- `collinear_marks([[0, 0], [0, 0], [1, 1]])` returns `-1` — the first two points are the same point, so there is no line.
- `collinear_marks([[1, 1]])` returns `-1` — one point is not enough to draw a line.

## Constraints
- `0 <= len(points) <= 30`
- Each item of `points` is a pair `[x, y]` with `-50 <= x <= 50` and `-50 <= y <= 50`.
