# The First Free Mark

## Task
A number line has positions `0`, `1`, `2`, and so on. You are given some ranges. A range `[a, b]` covers every whole-number position from `a` to `b`, including both `a` and `b`. Find the lowest position, starting from `0`, that no range covers.

Write `first_free(spans)`. Return that position.

## Input
- `spans` (list of pairs of integers): `spans[i] = [a, b]` is one range. `0 <= a <= 100` and `0 <= b <= 100`. It may be empty. There are at most `20` ranges.

## Output
An integer: the lowest position `0` or higher that no range covers. It is `0` when position `0` is not covered, and `0` when `spans` is empty. It is `101` when every position from `0` to `100` is covered.

## Notes
- Ranges can overlap, touch or sit inside each other. A position is covered if at least one range covers it.
- The ranges can come in any order.
- Ranges are meant to have `a <= b`. If a range has `a` greater than `b`, it covers nothing.

## Examples
- `first_free([])` returns `0` — there are no ranges, so position `0` is not covered.
- `first_free([[0, 1], [2, 3]])` returns `4` — the ranges cover `0`, `1`, `2` and `3`. Position `4` is the first one left.
- `first_free([[1, 2]])` returns `0` — the range starts at `1`, so position `0` is not covered.

## Constraints
- `0 <= len(spans) <= 20`, and every range has exactly `2` numbers
- `0 <= a <= 100` and `0 <= b <= 100`
