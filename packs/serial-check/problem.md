# The Serial Check

## Task
You are given a list of task numbers in the order they ran. The list is serial when each task's entries are all next to each other, in one block. It is interleaved when some task appears, then another task appears, and then the first task appears again. Write `serial_check(events)` and return `1` if the list is serial, or `0` if it is interleaved.

## Input
- `events` (list of integers): the task numbers, in order. It may be empty. At most `24` items. Each is from `0` to `12`.

## Output
`1` if every task number appears in one unbroken block, otherwise `0`.

## Notes
- A task that appears only once is always in one block.
- An empty list is serial.

## Examples
- `serial_check([1, 2, 1])` returns `0`. Task `1` runs, then task `2` runs, and then task `1` comes back. Task `1`'s entries are split.
- `serial_check([1, 1, 2, 2, 3])` returns `1`. Tasks `1`, `2` and `3` each appear in one block.
- `serial_check([])` returns `1`. There are no tasks, so nothing is split.

## Constraints
- `0 <= len(events) <= 24`, each `0..12`
