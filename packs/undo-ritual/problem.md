# The Undo Ritual

## Task
You are given a string of the letters `a`, `b`, `c` and the character `#`. Read it from left to right and keep a piece of text. A letter is added to the end of the text. A `#` removes the last letter of the text. If the text is empty, a `#` does nothing. Write `surviving_text(chant)` and return the text that is left at the end.

## Input
- `chant` (string): only the characters `a`, `b`, `c` and `#`. It may be empty. At most `40` characters.

## Output
A string: the text that is left. It is an empty string when nothing is left.

## Notes
- `#` removes only the last letter at that moment, not a letter written later.
- The `#` characters never appear in the result.
- A `#` when there is no text does nothing.

## Examples
- `surviving_text("ab#c")` returns `"ac"`. `a` and `b` are written. `#` removes `b`. Then `c` is written.
- `surviving_text("a##")` returns `""`. `a` is written and the first `#` removes it. The second `#` finds nothing to remove.
- `surviving_text("#ba")` returns `"ba"`. The first `#` finds no text, so it does nothing. Then `b` and `a` are written.

## Constraints
- `0 <= len(chant) <= 40`
- Only the characters `a`, `b`, `c` and `#` appear.
