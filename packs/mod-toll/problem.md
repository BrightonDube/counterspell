# The Mod Toll

## Task
You are given a list of integers and a number `m`. Add up the integers, then take the remainder when the sum is divided by `m`. The remainder must be from `0` to `m - 1`, even if the sum is negative. Write `mod_toll(values, m)` and return that remainder.

## Input
- `values` (list of integers): the numbers to add. It may be empty. At most `30` items. Each is from `-20` to `20`.
- `m` (integer): the number to divide by. `1 <= m <= 20`.

## Output
An integer from `0` to `m - 1`: the remainder of the sum divided by `m`.

## Notes
- Negative numbers lower the sum.
- The result is never negative. For example, a sum of `-3` with `m = 5` gives `2`, because `-3` is `2` more than `-5`.
- An empty list has a sum of `0`, so its remainder is `0`.

## Examples
- `mod_toll([7, 8, 9], 5)` returns `4` — the sum is `24`, and `24` divided by `5` leaves a remainder of `4`.
- `mod_toll([-1, 2], 5)` returns `1` — the sum is `1`, and `1` divided by `5` leaves a remainder of `1`.
- `mod_toll([], 7)` returns `0` — there are no numbers, so the sum is `0`.

## Constraints
- `0 <= len(values) <= 30`, each `-20..20`; `1 <= m <= 20`
