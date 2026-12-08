# The Tide Table

## Task
You are given the tide height for each hour, in hourly order. Write `first_drop(heights)` and return the position of the first hour whose height is lower than the hour just before it. Positions count from `0`. Return `-1` if there is no such hour.

## Input
- `heights` (list of integers): the height for each hour. It may be empty. At most `48` items. Each is from `0` to `100`.

## Output
An integer: the position of the first reading that is strictly lower than the reading before it, or `-1` if there is none.

## Notes
- The first hour has no hour before it, so it can never be a drop.
- "Lower" is strict. A reading equal to the one before is not a drop.
- A list with fewer than two readings has no drop.

## Examples
- `first_drop([3, 5, 5, 2])` returns `3`. The readings rise to `5`, stay level at `5`, and at position `3` the reading is `2`, which is lower than the `5` before it.
- `first_drop([1, 2, 3])` returns `-1`. The readings only rise, so there is no drop.
- `first_drop([7])` returns `-1`. There is only one reading, so there is nothing to compare it with.

## Constraints
- `0 <= len(heights) <= 48`
- `0 <= heights[i] <= 100`
