# Lantern Ledger

## Task
A meter starts at the reading `start`. You are given a list `changes`, in the order they happened. For each change, add it to the meter, then check whether the meter now equals `level`. Write `lantern_ledger(changes, start, level)` and return how many times the meter equals `level` after a change.

## Input
- `changes` (list of integers): the changes, in order. It may be empty. At most `32` items. Each is from `-100` to `100`.
- `start` (integer): the opening reading of the meter. `-100 <= start <= 100`.
- `level` (integer): the reading to look for. `-100 <= level <= 100`.

## Output
An integer: the number of changes after which the meter reads `level`. It is `0` for an empty list.

## Notes
- The opening reading is not checked. Only readings after a change count.
- The meter can go outside `-100` to `100` as changes are added.
- Every match counts, even in a row, and a change of `0` can match again.

## Examples
- `lantern_ledger([4, -2, 2, 0, -3], 1, 5)` returns `3`. The readings after each change are `5`, `3`, `5`, `5` and `2`. The first, third and fourth equal `5`.
- `lantern_ledger([], -2, -2)` returns `0`. The opening reading equals the level, but there are no changes, so nothing is counted.
- `lantern_ledger([-3, -2, 4, -4], 2, -3)` returns `2`. The readings are `-1`, `-3`, `1` and `-3`. The second and fourth equal `-3`.

## Constraints
- `0 <= len(changes) <= 32`
- `-100 <= changes[i], start, level <= 100`
