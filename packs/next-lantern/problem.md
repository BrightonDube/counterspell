# The Next Taller Lantern

## Task
Lanterns hang in a row, and each has a height. For each lantern, find the nearest lantern after it (to the right) that is strictly taller. The distance is the difference between their positions in the row. Write `next_taller(heights)` and return a list with that distance for every lantern, or `0` when no later lantern is taller.

## Input
- `heights` (list of integers): the height of each lantern, left to right. It may be empty. At most `40` items. Each is from `0` to `99`.

## Output
A list of integers with one item for each lantern, in the same order. Item `i` is the distance from lantern `i` to the nearest strictly taller lantern after it, or `0` if there is none.

## Notes
- Strictly taller means greater. A lantern of equal height does not count.
- Only lanterns after the current one count. Lanterns before it do not.
- A lantern that is right next to a taller one has distance `1`.

## Examples
- `next_taller([2, 4, 1, 3])` returns `[1, 0, 1, 0]` ΓÇö the `2` has the taller `4` one step on. The `4` has nothing taller after it. The `1` has the taller `3` one step on. The `3` is last.
- `next_taller([3, 1, 2])` returns `[0, 1, 0]` ΓÇö nothing after the `3` is taller. The `1` has the taller `2` one step on. The `2` is last.
- `next_taller([])` returns `[]` ΓÇö there are no lanterns.

## Constraints
- `0 <= len(heights) <= 40`
- `0 <= heights[i] <= 99`
