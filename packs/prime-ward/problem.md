# The Prime Ward

## Task
A prime number is a whole number of at least `2` that has no divisor except `1` and itself. Write `prime_ward(n)` and return how many prime numbers are at most `n`.

## Input
- `n` (integer): the limit. `0 <= n <= 200000`.

## Output
An integer: the number of primes `p` with `2 <= p <= n`. It is `0` when `n` is below `2`.

## Notes
- `0` and `1` are not prime.
- `2` is the smallest prime.

## Examples
- `prime_ward(10)` returns `4`. The primes up to `10` are `2`, `3`, `5` and `7`.
- `prime_ward(2)` returns `1`. `2` is prime.
- `prime_ward(1)` returns `0`. `1` is not prime, so there are none.

## Constraints
- `0 <= n <= 200000`
