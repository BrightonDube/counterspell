# The Shared Stem

## Task
You are given some words written as one string, with a comma between the words. The stem of a set of words is the beginning that all of them share. Write `common_stem(words)` and return the length of the longest stem that every word shares.

## Input
- `words` (string): words separated by commas. Only the letters `a` to `z` and commas. It may be empty. At most `40` characters.

## Output
An integer: the length of the longest beginning that every word shares. It is `0` when there are no words, or when the words share nothing at the start.

## Notes
- An empty entry (two commas in a row, or a comma at either end) is not a word and is ignored.
- A word can repeat. Repeats do not change the answer.
- If there is only one word, the shared beginning is the whole word.

## Examples
- `common_stem("cart,car,cargo")` returns `3`. All three words begin with `car`. After that the letters differ (`t`, the end of `car`, and `g`).
- `common_stem("cat,dog")` returns `0`. `c` and `d` are different, so nothing is shared.
- `common_stem("")` returns `0`. There are no words.

## Constraints
- `0 <= len(words) <= 40`
- `words` uses `a`-`z` and `,`
