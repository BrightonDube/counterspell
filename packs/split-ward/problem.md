# The Split Ward

## Task
You are given a dictionary and a string `s`. The dictionary is a list of words written in one string, with a comma between words. You can cut `s` into pieces from left to right. Every piece must be a word from the dictionary, and the pieces must use up all of `s`.

Write `can_segment(words, s)`. Return `1` if `s` can be cut this way. Return `0` if it cannot.

## Input
- `words` (string): the dictionary. Words are lowercase letters `a` to `z`, with a comma between them. It may be empty. At most `40` characters.
- `s` (string): the text to cut. Lowercase letters `a` to `z` only. It may be empty. At most `12` characters.

## Output
`1` if `s` can be cut into dictionary words, otherwise `0`.

## Notes
- A word may be used as many times as you like.
- An empty piece in `words` (two commas in a row, or a comma at the start or end) is not a word. Ignore it.
- A word may be listed more than once. This does not change the answer.
- An empty `s` needs no words, so the answer is `1`, even when the dictionary is empty.
- Cutting from the left with the first word that fits can lead to a dead end. A different word at the same place may work.

## Examples
- `can_segment("cat,dog", "catdog")` returns `1` — `catdog` is the word `cat` followed by the word `dog`.
- `can_segment("cat,dog", "catbird")` returns `0` — after `cat`, the text `bird` is left, and `bird` is not a word.
- `can_segment("cat,dog", "")` returns `1` — the empty string needs no words.

## Constraints
- `0 <= len(words) <= 40`
- `0 <= len(s) <= 12`
- `words` uses only the letters `a` to `z` and commas. `s` uses only the letters `a` to `z`.
