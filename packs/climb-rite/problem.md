# The Climb Rite

## Task
A staircase has `steps` steps. You start at the bottom. Each move takes you up `1` step or `2` steps. You want to reach the top exactly.

Write `climb_ways(steps)`. Return how many different ways there are to reach the top. Two ways are different if the moves are in a different order.

## Input
- `steps` (integer): the number of steps in the staircase. `0 <= steps <= 40`.

## Output
An integer: the number of different ways to reach the top. The answer for `steps = 0` is `1`, because you are already at the top and need no moves.

## Notes
- Order matters. Moving `1` then `2` is a different way from moving `2` then `1`.
- You must land on the top step exactly. You cannot go past it.
- The largest answer, for `steps = 40`, is about `1.7 × 10^8`, so it fits in a normal integer in every language.

## Examples
- `climb_ways(0)` returns `1` — you are already at the top, so the one way is to make no moves.
- `climb_ways(3)` returns `3` — the ways are `1+1+1`, `1+2` and `2+1`.
- `climb_ways(5)` returns `8` — the ways to reach step `5` are the ways to reach step `4` plus the ways to reach step `3`, which is `5 + 3`.

## Constraints
- `0 <= steps <= 40`
