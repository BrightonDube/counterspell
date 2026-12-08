# The Header Check

## Task
A message header is a list of four numbers: `[version, sender, seq, length]`. A header is valid when every one of these four rules holds:
- `version` is `1` or `2`.
- `sender` is from `0` to `255`.
- `seq` is from `0` to `65535`.
- `length` is from `0` to `1500`.

Write `header_check(env)` and return `1` if the header is valid, or `0` if any number is outside its rule.

## Input
- `env` (list of integers): exactly `4` numbers, in the order `version`, `sender`, `seq`, `length`. Each is from `-1` to `70000`.

## Output
`1` if all four numbers are inside their ranges, otherwise `0`.

## Notes
- All four rules must hold at the same time. One number outside its range makes the answer `0`.
- The ranges include their end values. For example, a `length` of `1500` is valid.

## Examples
- `header_check([1, 5, 10, 100])` returns `1`. `version` is `1`, `sender` is `5`, `seq` is `10` and `length` is `100`. All four are inside their ranges.
- `header_check([3, 5, 10, 100])` returns `0`. `version` is `3`, which is not `1` or `2`.
- `header_check([1, 5, -1, 100])` returns `0`. `seq` is `-1`, which is below `0`.

## Constraints
- `len(env) = 4`, each field `-1` to `70000`
