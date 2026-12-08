# The Longest Word

## Task
You are given some words written as one string, with a comma between the words. Write `longest_word(words)` and return the number of letters in the longest word.

## Input
- `words` (string): words separated by commas. Only the letters `a` to `z` and commas. It may be empty. At most `40` characters.

## Output
An integer: the length of the longest word. It is `0` when there are no words.

## Notes
- An empty entry (two commas in a row, or a comma at either end) is not a word and is ignored.
- Commas are separators. They are not counted as letters.
- Words may repeat. Repeats do not change the answer.

## Examples
- `longest_word("cat,lantern,dog")` returns `7`. The words have `3`, `7` and `3` letters. The longest is `lantern`, with `7`.
- `longest_word("")` returns `0`. There are no words.
- `longest_word("a,bb,ccc")` returns `3`. The words have `1`, `2` and `3` letters.

## Constraints
- `0 <= len(words) <= 40`
- `words` uses `a`-`z` and `,`
