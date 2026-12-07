# The Lantern Watch

## Task
You are given some ranges on a number line. A range `[a, b]` includes every whole number from `a` to `b`, including both `a` and `b`. You want to place points on the number line so that every range contains at least one point. A point can be any whole number, and one point can be inside many ranges. Find the fewest points you need.

Write `watch_points(spans)`. Return that fewest number of points.

## Input
- `spans` (list of pairs of integers): `spans[i] = [a, b]` is one range. `0 <= a <= 100` and `0 <= b <= 100`. It may be empty. There are at most `20` ranges.

## Output
An integer: the fewest points such that every range contains at least one point. It is `0` when there are no ranges.

## Notes
- A point on the end of a range, such as the point `2` for the range `[2, 5]` or `[0, 2]`, is inside that range.
- Ranges can overlap, touch, repeat or come in any order.
- Ranges are meant to have `a <= b`. If a range has `a` greater than `b`, it is ignored and needs no point.

## Examples
- `watch_points([[0, 2], [1, 3]])` returns `1` — the point `1` (or `2`) is inside both ranges.
- `watch_points([[0, 1], [2, 3]])` returns `2` — no whole number is inside both ranges, so each needs its own point.
- `watch_points([[0, 9], [1, 2], [3, 4], [5, 6], [7, 8]])` returns `4` — the four small ranges need one point each, and any of those points is also inside `[0, 9]`.

## Constraints
- `0 <= len(spans) <= 20`, and every range has exactly `2` numbers
- `0 <= a <= 100` and `0 <= b <= 100`
