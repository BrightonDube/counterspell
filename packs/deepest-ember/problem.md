# The Deepest Ember

## Task
You are given a string made only of the characters `(` and `)`. Read it from left to right. Each `(` opens one level. Each `)` closes the level that is open now, if there is one. A `)` with no open level is ignored.

Write `deepest_ember(inscription)`. Return the largest number of levels that were open at the same time while you read the string.

## Input
- `inscription` (string): the characters to read. Every character is `(` or `)`. It may be empty. At most `40` characters.

## Output
An integer: the largest number of levels open at once. It is `0` if no `(` ever appears, including when the string is empty.

## Notes
- A `)` when no level is open does nothing. It does not make the count go below `0`.
- The string does not have to be balanced. Levels that are never closed still count while they are open.
- Return the highest count reached during the whole string, not the count at the end.

## Examples
- `deepest_ember("(())")` returns `2` — two levels are open after the first two characters.
- `deepest_ember(")(")` returns `1` — the `)` is ignored because no level is open. Then the `(` opens one level.
- `deepest_ember(")")` returns `0` — no level is ever opened.

## Constraints
- `0 <= len(inscription) <= 40`
- Every character of `inscription` is `(` or `)`.
