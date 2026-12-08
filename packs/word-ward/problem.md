# The Word Ward

## Task
You are given some words written as one string, with a comma between the words, and one more word to look for. Write `has_word(words, word)` and return `1` if `word` is exactly one of the words in the list, or `0` if it is not.

## Input
- `words` (string): words separated by commas. Only the letters `a` to `z` and commas. It may be empty. At most `40` characters.
- `word` (string): the word to look for. Only the letters `a` to `z`. It may be empty. At most `12` letters.

## Output
`1` if `word` is equal to a whole entry in `words`, otherwise `0`.

## Notes
- The whole entry must be equal. A word that is only the start of an entry, or only part of it, does not count.
- An empty entry (two commas in a row, or a comma at either end) is not a word and is ignored.
- The empty string is never a word, so an empty `word` always gives `0`.
- A word that appears several times in `words` still gives the same answer.

## Examples
- `has_word("cat,car,dog", "car")` returns `1` — `car` is one of the entries.
- `has_word("cat,car,dog", "ca")` returns `0` — `ca` is only the start of `cat` and `car`. It is not an entry on its own.
- `has_word("", "cat")` returns `0` — the list has no words.

## Constraints
- `0 <= len(words) <= 40`, `0 <= len(word) <= 12`
- `words` uses `a`-`z` and `,`; `word` uses `a`-`z`
