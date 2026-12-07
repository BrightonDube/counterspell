# The Bit Isolate

## Task
Find the lowest `1` in the binary form of a number, and return its value. Binary is the way a computer writes a number using only the digits `0` and `1`. Each binary digit has a value: from right to left they are `1`, `2`, `4`, `8`, and so on. For example, `12` is written `1100` in binary. Its lowest `1` is in the `4` place, so the answer is `4`.

Write `bit_isolate(n)`. Return the value of the lowest `1` in the binary form of `n`. Return `0` when `n` is `0`.

## Input
- `n` (integer): the number to look at. `0 <= n <= 9007199254740991` (that is `2^53 - 1`).

## Output
An integer: the value of the lowest `1` in the binary form of `n`. It is always `1`, `2`, `4`, `8`, and so on. It is `0` when `n` is `0`, because `0` has no `1`.

## Notes
- `n` can have up to 53 binary digits. In Java use `long`, and in C++ use `long long`, because `n` does not fit in 32 bits.
- In JavaScript, the bitwise operators (`&`, `|`, `<<`, `>>`) only work on 32 bits, so they give wrong answers when used on a large `n`. Use arithmetic on the whole number instead, such as `%`, `*` and `/`.

## Examples
- `bit_isolate(12)` returns `4` — `12` is `1100` in binary. The lowest `1` is in the `4` place.
- `bit_isolate(7)` returns `1` — `7` is `111` in binary. The lowest `1` is in the `1` place.
- `bit_isolate(0)` returns `0` — `0` has no `1`.

## Constraints
- `0 <= n <= 9007199254740991` (`2^53 - 1`)
