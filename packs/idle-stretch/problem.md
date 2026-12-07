# The Idle Stretch

## Task
A day is a row of positions `0`, `1`, ..., `t`. You are given some busy ranges. A range `[a, b]` makes every whole-number position from `a` to `b` busy, including both `a` and `b`. A position that is not busy is idle. Find the longest run of idle positions that sit one right after another.

Write `idle_stretch(spans, t)`. Return the length of that longest run.

## Input
- `spans` (list of pairs of integers): `spans[i] = [a, b]` is one busy range. `0 <= a <= 100` and `0 <= b <= 100`. It may be empty. There are at most `20` ranges.
- `t` (integer): the last position of the day. Only positions `0` to `t` count. `0 <= t <= 100`.

## Output
An integer: the length of the longest run of idle positions among positions `0` to `t`. It is `0` when every position is busy. It is `t + 1` when no position is busy.

## Notes
- A range can reach past `t`. Only the part from `0` to `t` counts. A range that lies entirely after `t` has no effect.
- Ranges can overlap or come in any order.
- Ranges are meant to have `a <= b`. If a range has `a` greater than `b`, it makes nothing busy.

## Examples
- `idle_stretch([[0, 1], [3, 4]], 5)` returns `1` — positions `0`, `1`, `3` and `4` are busy. Positions `2` and `5` are idle, each on its own, so the longest run has length `1`.
- `idle_stretch([], 5)` returns `6` — nothing is busy, so all six positions `0` to `5` are idle.
- `idle_stretch([[1, 3]], 5)` returns `2` — positions `1`, `2` and `3` are busy. Positions `4` and `5` are idle together.

## Constraints
- `0 <= len(spans) <= 20`, and every range has exactly `2` numbers
- `0 <= a <= 100` and `0 <= b <= 100`
- `0 <= t <= 100`
