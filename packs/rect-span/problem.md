# The Rect Span

## Task
A rectangle with sides parallel to the axes is described by two opposite corners, `[x1, y1, x2, y2]`. The two corners may be given in any order, so `x1` may be larger than `x2`, and `y1` may be larger than `y2`. You are given two such rectangles. Write `rect_span(a, b)` and return the area of the part where the two rectangles overlap.

## Input
- `a` (list of integers): exactly `4` numbers `[x1, y1, x2, y2]`. Each is from `-50` to `50`.
- `b` (list of integers): the four coordinates of the second rectangle, with the same limits.

## Output
An integer: the area of the overlap. It is `0` when the rectangles only touch or do not meet.

## Notes
- For each side pair, the smaller number is the lower edge and the larger number is the upper edge. Work this out for `x` and for `y` separately.
- Rectangles that touch along an edge or at a corner share no area.
- The overlap on one axis is the smaller upper edge minus the larger lower edge. If that is negative, there is no overlap on that axis.

## Examples
- `rect_span([0, 0, 2, 2], [1, 1, 3, 3])` returns `1`. The overlap runs from `1` to `2` across and from `1` to `2` up, which is `1 * 1`.
- `rect_span([0, 0, 1, 1], [1, 1, 2, 2])` returns `0`. The rectangles meet only at the corner `(1, 1)`, so they share no area.
- `rect_span([0, 0, 4, 4], [1, 1, 2, 2])` returns `1`. The second rectangle is inside the first, so the overlap is the whole second rectangle, `1 * 1`.

## Constraints
- `len(a) == len(b) == 4`, each coordinate `-50..50`
