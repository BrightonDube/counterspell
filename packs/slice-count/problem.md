# The Slice Count

## Task
A computer shares its processor between tasks by giving each task short turns. A turn lasts at most `q` time units, and it is called a time slice. A task that needs `b` time units takes `ceil(b / q)` turns. `ceil` means "round up to the next whole number", so `ceil(5 / 2)` is `3`. A task that needs `0` time units takes `0` turns.

Write `slice_count(bursts, q)`. Return the total number of turns needed by all the tasks.

## Input
- `bursts` (list of integers): `bursts[i]` is the number of time units that task `i` needs. It may be empty. `0 <= len(bursts) <= 16`. `0 <= bursts[i] <= 60`.
- `q` (integer): the most time units one turn can last. `1 <= q <= 12`.

## Output
An integer: the sum of `ceil(bursts[i] / q)` over all the tasks. It is `0` when `bursts` is empty.

## Notes
- A task whose time is an exact multiple of `q` needs no extra turn. For example, a task of `4` time units with `q = 4` takes exactly `1` turn.
- A turn is never shared between two tasks. Each task is counted on its own.

## Examples
- `slice_count([5, 3, 0], 2)` returns `5` — the tasks take `3`, `2` and `0` turns, and `3 + 2 + 0 = 5`.
- `slice_count([], 3)` returns `0` — there are no tasks, so there are no turns.
- `slice_count([4, 4], 4)` returns `2` — each task takes exactly `1` turn.

## Constraints
- `0 <= len(bursts) <= 16` and `0 <= bursts[i] <= 60`
- `1 <= q <= 12`
