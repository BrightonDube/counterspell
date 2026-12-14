# The Corner Turns

## Task
A path visits a list of points on a flat grid, in order. Each point is a pair `[x, y]`. At every point except the first and the last, the path comes in from the point before it and goes out to the point after it. At that point it turns left, turns right, or does not turn.

Write `corner_turns(points)`. Return how many of these points are a left turn.

## Input
- `points` (list of pairs of integers): the points in the order the path visits them. Each item is `[x, y]` with `-50 <= x <= 50` and `-50 <= y <= 50`. It may be empty. At most `30` items.

## Output
An integer: the number of points where the path turns left. It is `0` when there are fewer than three points.

## Notes
- Draw the grid as usual: `x` grows to the right and `y` grows upwards. A left turn is a counter-clockwise turn on that grid.
- Only the points that have a point before them and a point after them can turn. The first and the last point never count.
- Going straight on is not a turn, so it does not count.
- Turning back the way you came (a U-turn) does not count.
- If two points in a row are the same point, the step between them has no direction, and the turn at that point does not count.
- A right turn does not count. Count left turns only.

## Examples
- `corner_turns([[0, 0], [1, 0], [1, 1]])` returns `1` — the path goes right along the bottom, then turns up. Turning from right to up is a left turn.
- `corner_turns([[0, 0], [1, 0], [1, -1]])` returns `0` — the path goes right, then turns down. That is a right turn.
- `corner_turns([[0, 0], [1, 0], [2, 0]])` returns `0` — the path goes straight on, so there is no turn.

## Constraints
- `0 <= len(points) <= 30`
- Each item of `points` is a pair `[x, y]` with `-50 <= x <= 50` and `-50 <= y <= 50`.
