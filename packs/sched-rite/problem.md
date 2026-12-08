# The Sched Rite

## Task
You are given rules about tasks. A rule `[a, b]` means task `a` must be finished before task `b` can start. The rules can be followed only if there is no circle of rules, such as `a` before `b` and `b` before `a`. Write `sched_rite(pairs)` and return `1` if the rules can be followed, or `0` if some task would have to come before itself.

## Input
- `pairs` (list of pairs of integers): each item `[a, b]` is a rule. It may be empty. At most `24` items. Each task number is from `0` to `12`.

## Output
`1` when the rules have no circle. `0` when there is a circle.

## Notes
- A circle can be long, for example `a` before `b`, `b` before `c`, and `c` before `a`.
- Tasks that appear in no rule do not matter.
- A rule `[a, a]` is a circle.

## Examples
- `sched_rite([[1, 2], [2, 3]])` returns `1`. Task `1` comes before `2`, and `2` before `3`. That is a valid order.
- `sched_rite([[1, 2], [2, 1]])` returns `0`. Task `1` must come before `2` and task `2` before `1`. Each waits for the other.
- `sched_rite([])` returns `1`. There are no rules, so any order works.
- `sched_rite([[4, 4]])` returns `0`. Task `4` would have to finish before it could start.

## Constraints
- `0 <= len(pairs) <= 24` rows of `[a, b]` with `0 <= a, b <= 12`
