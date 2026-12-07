# The Coin Rite

## Task
You have several kinds of coins. Each kind has a value. You may use as many coins of each kind as you need. Find the fewest coins whose values add up to exactly `target`.

Write `coin_rite(coins, target)`. Return that fewest number of coins. Return `-1` if no mix of coins adds up to exactly `target`.

## Input
- `coins` (list of integers): the value of each kind of coin. It has at least `1` and at most `12` items, and `1 <= coins[i] <= 60`. The same value may appear more than once.
- `target` (integer): the amount to pay. `0 <= target <= 300`.

## Output
An integer: the fewest coins that add up to exactly `target`. It is `0` when `target` is `0`. It is `-1` when no mix of coins adds up to exactly `target`.

## Notes
- You may use one kind of coin many times, or not at all.
- The total must be exactly `target`. Paying more than `target` does not count.

## Examples
- `coin_rite([1, 2, 5], 11)` returns `3` — use `5 + 5 + 1`. No mix of 2 coins makes `11`.
- `coin_rite([2], 3)` returns `-1` — every total made of `2`s is even, so `3` cannot be paid.
- `coin_rite([1], 0)` returns `0` — nothing is owed, so no coins are needed.

## Constraints
- `1 <= len(coins) <= 12`
- `1 <= coins[i] <= 60`
- `0 <= target <= 300`
