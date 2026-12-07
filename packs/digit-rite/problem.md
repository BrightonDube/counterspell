# The Digit Rite

## Task
Count the digits of a number that divide the number evenly.

Write `digit_rite(n)`. Look at each digit of `n`. A digit counts when it is not `0` and `n` divides by it with no remainder. Return how many digits count.

## Input
- `n` (integer): the number to check. `0 <= n <= 1000000000`.

## Output
An integer: how many digits of `n` count.

## Notes
- Check every digit position. If the same digit appears twice, it counts twice.
- The digit `0` never counts. You cannot divide by zero.
- When `n` is `0`, its only digit is `0`, so the answer is `0`.

## Examples
- `digit_rite(128)` returns `3` — the digits are `1`, `2` and `8`, and `128` divides evenly by each of them.
- `digit_rite(101)` returns `2` — the digits are `1`, `0` and `1`. The `0` does not count. Each `1` counts.
- `digit_rite(7)` returns `1` — the only digit is `7`, and `7` divides evenly by `7`.

## Constraints
- `0 <= n <= 1000000000`
