# The Candle Decode

## Task
You are given a string of digits. Cut it into pieces from left to right so that every digit is in exactly one piece. A piece is allowed in two cases:
- It is one digit that is not `0`.
- It is two digits that make a number from `10` to `26`.

Each allowed piece stands for one letter. The letters themselves do not matter here. Only the number of different ways to cut the string matters.

Write `decode_ways(glyphs)`. Return how many different ways there are to cut the whole string into allowed pieces.

## Input
- `glyphs` (string): only digit characters. It may be empty. At most `40` digits.

## Output
An integer: the number of different ways to cut the string. It is `0` when no way works.

## Notes
- An empty string has exactly one way to cut it: no pieces at all. So the answer is `1`.
- A piece never starts with `0`. So `0` alone is not allowed, and `06` is not allowed. A `0` can only be the second digit of `10` or `20`.
- A two-digit piece must be from `10` to `26`. For example `27` and `30` are not allowed pieces, but `2` and `7` are.
- Two cuts are different if the pieces are different. `1|2` and `12` are two different ways to cut `12`.

## Examples
- `decode_ways("")` returns `1` — there is nothing to cut, and that counts as one way.
- `decode_ways("12")` returns `2` — the string can be cut as `1|2` or kept as `12`. Both pieces are allowed.
- `decode_ways("06")` returns `0` — a piece cannot start with `0`, so there is no way to cut it.

## Constraints
- `0 <= len(glyphs) <= 40`
- Every character is a digit.
