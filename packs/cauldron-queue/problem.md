# The Cauldron Line

## Task
A line of people starts empty. You are given a list of events, in order. An event that is a positive number means one person joins the back of the line. An event that is `0` means the person at the front of the line is served and leaves. If the line is empty, a `0` does nothing.

Write `servings(ops)`. Return how many people were served in total.

## Input
- `ops` (list of integers): the events, in order. `0 <= ops[i] <= 99`. It may be empty. At most `40` items.

## Output
An integer: how many `0` events served a person. It is `0` when `ops` is empty.

## Notes
- A positive number only means "a person joins". The size of the number does not matter.
- A `0` that finds the line empty serves nobody, so it is not counted.
- People who are still in the line at the end were not served, so they are not counted.

## Examples
- `servings([2, 4, 0])` returns `1` — two people join, then the `0` serves the first one.
- `servings([3, 0, 0])` returns `1` — one person joins and is served. The second `0` finds the line empty.
- `servings([])` returns `0` — nothing happens.

## Constraints
- `0 <= len(ops) <= 40`
- `0 <= ops[i] <= 99`
