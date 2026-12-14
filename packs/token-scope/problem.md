# The Token Scope

## Task
A pass is a small record with a list of codes it grants and an expiry time. You are given the list of `required` codes, the list of `granted` codes, the `expiry` time, and the current time `now`. The pass is accepted when two things are both true: every code in `required` is in `granted`, and `now` is before `expiry`. Write `scope_ok(required, granted, expiry, now)` and return `1` if the pass is accepted, otherwise `0`.

## Input
- `required` (list of integers): the codes that are needed. It may be empty. At most `8` items. Each is from `0` to `30`.
- `granted` (list of integers): the codes that the pass grants. It may be empty. At most `8` items. Each is from `0` to `30`.
- `expiry` (integer): the time at which the pass stops working. `-1 <= expiry <= 1000`.
- `now` (integer): the current time. `0 <= now <= 1000`.

## Output
`1` when every required code is in `granted` and `now < expiry`. Otherwise `0`.

## Notes
- "Before" is strict. At the expiry time the pass has already stopped working.
- If `required` is empty, the codes are always covered, so only the time matters.
- An `expiry` of `-1` is before every possible `now`, so the pass never works.
- A code that is listed twice in `required` or in `granted` makes no difference.

## Examples
- `scope_ok([1, 2], [1, 2, 3], 10, 5)` returns `1`. Both required codes `1` and `2` are granted, and `5` is before `10`.
- `scope_ok([1, 4], [1, 2, 3], 10, 5)` returns `0`. Code `4` is required, but it is not granted.
- `scope_ok([1], [1], 10, 10)` returns `0`. Code `1` is granted, but `now` is `10`, which is not before the expiry `10`.

## Constraints
- `0 <= len(required), len(granted) <= 8`, codes `0` to `30`; `-1 <= expiry <= 1000`; `0 <= now <= 1000`
