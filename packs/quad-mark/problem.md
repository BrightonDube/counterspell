# The Quad Mark

## Task
A point has two coordinates, `x` (across) and `y` (up). The plane is split into four quadrants:
- quadrant `1`: `x` is positive and `y` is positive;
- quadrant `2`: `x` is negative and `y` is positive;
- quadrant `3`: `x` is negative and `y` is negative;
- quadrant `4`: `x` is positive and `y` is negative.

A point on an axis (`x` is `0` or `y` is `0`) is in no quadrant. Write `quad_mark(x, y)` and return the number of the quadrant, or `0` if the point is on an axis.

## Input
- `x` (integer): `-100 <= x <= 100`.
- `y` (integer): `-100 <= y <= 100`.

## Output
An integer: `1`, `2`, `3` or `4` for the quadrant, or `0` when the point is on an axis.

## Notes
- The point `(0, 0)` is on both axes, so the answer is `0`.

## Examples
- `quad_mark(3, 4)` returns `1`. `x` is positive and `y` is positive.
- `quad_mark(-3, 4)` returns `2`. `x` is negative and `y` is positive.
- `quad_mark(0, 5)` returns `0`. `x` is `0`, so the point is on the vertical axis.

## Constraints
- `-100 <= x, y <= 100`
