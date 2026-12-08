# The Lit Combos

## Task
You have several kinds of coins. Each kind has a value, and you may use each kind as many times as you like. A mix is a count of how many coins of each kind you use. Count the different mixes whose values add up to exactly `target`. Two mixes are the same if they use the same number of coins of each kind, whatever the order is.

Write `count_mixes(coins, target)`. Return the number of different mixes.

## Input
- `coins` (list of integers): the value of each kind of coin. It has at least `1` and at most `12` items. `1 <= coins[i] <= 60`.
- `target` (integer): the amount to pay. `0 <= target <= 300`.

## Output
An integer: the number of different mixes that add up to exactly `target`. It is `0` if no mix works. It is `1` when `target` is `0`, because the empty mix, with no coins, adds up to `0`.

## Notes
- Order does not matter. Paying `1 + 2` and `2 + 1` is the same mix, so it is counted once.
- Each item of `coins` is its own kind, even if another item has the same value. For example, with `coins = [1, 1]` and `target = 1`, the answer is `2`: you can use the first kind or the second kind.
- You may use a kind many times, or not at all.
- The total must be exactly `target`. Paying more does not count.

## Examples
- `count_mixes([1, 2, 5], 5)` returns `4` — the mixes are `5`, `2+2+1`, `2+1+1+1` and `1+1+1+1+1`.
- `count_mixes([2], 3)` returns `0` — every total made of `2`s is even, so `3` cannot be paid.
- `count_mixes([1], 0)` returns `1` — the only mix is the empty mix, which uses no coins.

## Constraints
- `1 <= len(coins) <= 12`
- `1 <= coins[i] <= 60`
- `0 <= target <= 300`
