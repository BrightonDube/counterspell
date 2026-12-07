# The Rune Brackets

## Task
Check whether a string of brackets is balanced. A string is balanced when every opening bracket has a closing bracket of the same kind, and the pairs nest properly: an inner pair must close before the pair around it closes.

Write `nested_runes(inscription)`. Return `1` if the string is balanced and `0` if it is not.

## Input
- `inscription` (string): the brackets to check. It uses only these six characters: `(`, `)`, `[`, `]`, `{` and `}`. It may be empty. Its length is at most 40.

## Output
`1` if the string is balanced, otherwise `0`. The empty string is balanced, so it returns `1`.

## Notes
- The matching pairs are `()`, `[]` and `{}`.
- A closing bracket must match the most recent opening bracket that has not been closed yet.
- A closing bracket with no opening bracket waiting is not balanced. An opening bracket that is never closed is not balanced.

## Examples
- `nested_runes("()[]{}")` returns `1` — three separate pairs, one after the other.
- `nested_runes("([)]")` returns `0` — the `)` comes while the `[` is still open, so the `(` and `)` are not properly nested.
- `nested_runes("((()))")` returns `1` — three pairs, each one inside the next.

## Constraints
- `0 <= len(inscription) <= 40`
- Only the six characters `(`, `)`, `[`, `]`, `{` and `}` appear.
