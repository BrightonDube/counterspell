# The Longest Sound Passage

## Task
You are given a string made only of the characters `(` and `)`. A balanced block is a run of characters next to each other in the string where every `(` is closed by a later `)` inside the run, and every `)` closes an earlier `(` inside the run. Nothing is left open at the end of the block.

Write `longest_nested(inscription)`. Return the length of the longest balanced block that you can find inside the string. If there is none, return `0`.

## Input
- `inscription` (string): the characters to read. Every character is `(` or `)`. It may be empty. At most `40` characters.

## Output
An integer: the length of the longest balanced block, counted in characters. It is `0` when no balanced block exists, including when the string is empty.

## Notes
- A balanced block is always made of whole pairs, so its length is even.
- The block must be a run of characters next to each other. You cannot skip characters inside it.
- The longest balanced block can start anywhere. It does not have to start at the first character or end at the last.
- The string as a whole does not have to be balanced.

## Examples
- `longest_nested("(())()")` returns `6` — the whole string is balanced: `(())` followed by `()`.
- `longest_nested(")(()")` returns `2` — the first `)` has nothing to close, so the block cannot start there. The last two characters, `()`, are the longest balanced block.
- `longest_nested("")` returns `0` — an empty string has no block.

## Constraints
- `0 <= len(inscription) <= 40`
- Every character of `inscription` is `(` or `)`.
