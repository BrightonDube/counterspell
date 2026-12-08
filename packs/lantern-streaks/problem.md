# The Lantern Streak

## Task
A street has a row of lanterns. Each lantern is lit or dark. Start at the last lantern and move toward the first one. Count the lit lanterns in a row until you reach a dark lantern or run out of lanterns. Write `lit_streak(lights)` and return that count.

## Input
- `lights` (list of integers): the lanterns in street order. `1` is lit and `0` is dark. It may be empty. At most `40` items.

## Output
An integer: how many lit lanterns there are in a row at the end of the list. It is `0` when the list is empty or the last lantern is dark.

## Notes
- Only the lit lanterns at the very end count. Lit lanterns earlier in the list do not.
- A dark lantern stops the count even if lit lanterns come before it.

## Examples
- `lit_streak([1, 0, 1, 1, 1])` returns `3` ΓÇö the last three lanterns are lit in a row. The dark lantern before them stops the count.
- `lit_streak([0, 1, 1, 0])` returns `0` ΓÇö the last lantern is dark, so the count stops at once. The lit lanterns before it do not count.
- `lit_streak([0, 0, 0])` returns `0` ΓÇö every lantern is dark.

## Constraints
- `0 <= len(lights) <= 40`
- `lights[i]` is `0` or `1`.
