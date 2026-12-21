# Fewest New Runes

## Task
You are given a string made only of the characters `(` and `)`. A string is balanced when every `(` is closed by a later `)` and every `)` closes an earlier `(`, with nothing left over. You may insert extra `(` or `)` characters anywhere in the string. You may not remove or move any character.

Write `fewest_inserts(inscription)`. Return the smallest number of characters you must insert to make the string balanced.

## Input
- `inscription` (string): the characters to fix. Every character is `(` or `)`. It may be empty. At most `40` characters.

## Output
An integer: the smallest number of characters to insert. It is `0` when the string is already balanced, and also when it is empty.

## Notes
- A `)` that comes when no `(` is waiting to be closed needs a new `(` inserted before it.
- A `(` that is never closed needs a new `)` inserted after it.
- A new `)` cannot close a `(` that comes later in the string. The order of the characters matters.
- You return how many characters to insert, not the fixed string.

## Examples
- `fewest_inserts("(())")` returns `0` — the string is already balanced.
- `fewest_inserts(")(")` returns `2` — the `)` needs a `(` before it, and the `(` needs a `)` after it. That is two insertions.
- `fewest_inserts("(((")` returns `3` — each of the three `(` needs its own `)` after it.

## Constraints
- `0 <= len(inscription) <= 40`
- Every character of `inscription` is `(` or `)`.
