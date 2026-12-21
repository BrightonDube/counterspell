# The Bit Count

## Task
Count the `1`s in the binary form of a number. Binary is the way a computer writes a number using only the digits `0` and `1`. For example, `13` is written `1101` in binary, which has three `1`s.

Write `bit_count(n)`. Return how many `1`s the binary form of `n` has.

## Input
- `n` (integer): the number to look at. `0 <= n <= 9007199254740991` (that is `2^53 - 1`).

## Output
An integer: the number of `1`s in the binary form of `n`. For `n = 0` the answer is `0`.

## Notes
- `n` can have up to 53 binary digits. In Java use `long`, and in C++ use `long long`, because `n` does not fit in 32 bits.
- In JavaScript, the bitwise operators (`&`, `|`, `<<`, `>>`) only work on 32 bits, so they give wrong answers when used on a large `n`. Use arithmetic on the whole number instead, such as `n % 2` and `Math.floor(n / 2)`.

## Examples
- `bit_count(13)` returns `3` — `13` is `1101` in binary, which has three `1`s.
- `bit_count(0)` returns `0` — `0` has no `1`s.
- `bit_count(255)` returns `8` — `255` is `11111111` in binary, which has eight `1`s.

## Constraints
- `0 <= n <= 9007199254740991` (`2^53 - 1`)
