# The Lock Order

## Task
Write `lock_order(wards, lens)`. Several tasks each use some locks in a fixed order. A lock is a numbered resource, and a task may use the same lock more than once. The list `wards` holds the lock numbers of all tasks, one task after another. The list `lens` says how many numbers in `wards` belong to each task. Two different locks `a` and `b` conflict if some task uses `a` before `b` and some task uses `b` before `a`. The two tasks may be the same task. Return `1` if no pair of locks conflicts, and `0` otherwise.

## Input
- `wards` (list of integers): the lock numbers of every task, joined in order.
- `lens` (list of integers): `lens[i]` is the number of entries in `wards` that belong to task `i`.

## Output
Return `1` if no two locks conflict, or `0` if some two locks conflict.

## Notes
- The lengths in `lens` always add up to the length of `wards`. Every entry of `wards` belongs to one task.
- "Before" means anywhere earlier in the same task, not only right before.
- A lock never conflicts with itself. A pair of two equal numbers is ignored, so a task like `1, 1` is fine. A task like `1, 2, 1` is not fine: it uses `1` before `2` and `2` before `1`.

## Examples
- `lock_order([1, 2, 2, 1], [2, 2])` returns `0`. Task 0 uses `1` then `2`. Task 1 uses `2` then `1`. These orders conflict.
- `lock_order([1, 2, 3, 1, 3], [3, 2])` returns `1`. Task 0 is `[1, 2, 3]` and task 1 is `[1, 3]`. Both use `1` before `3`.
- `lock_order([1, 2, 3, 4], [2, 2])` returns `1`. The two tasks share no lock, so nothing conflicts.

## Constraints
- `1 <= len(lens) <= 8`
- `1 <= lens[i] <= 8`
- `len(wards) = sum(lens) <= 24`
- `0 <= wards[i] <= 30`
