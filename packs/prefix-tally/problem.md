# The Prefix Tally

## Task
You are given some words written as one string, with a comma between the words, and a prefix. A word begins with the prefix when its first letters are the prefix. Write `prefix_count(words, prefix)` and return how many of the words begin with `prefix`.

## Input
- `words` (string): words separated by commas. Only the letters `a` to `z` and commas. It may be empty. At most `40` characters.
- `prefix` (string): only the letters `a` to `z`. It may be empty. At most `12` letters.

## Output
An integer: the number of words that begin with `prefix`. It is `0` when no word does.

## Notes
- An empty entry (two commas in a row, or a comma at either end) is not a word and is ignored.
- A word that appears several times is counted each time it appears.
- A word equal to the prefix counts too, because it begins with the prefix.
- An empty prefix is the beginning of every word, so every word counts.

## Examples
- `prefix_count("cat,car,dog", "ca")` returns `2`. `cat` and `car` begin with `ca`. `dog` does not.
- `prefix_count("cat,car,dog", "x")` returns `0`. No word begins with `x`.
- `prefix_count("", "ca")` returns `0`. There are no words.

## Constraints
- `0 <= len(words) <= 40`, `0 <= len(prefix) <= 12`
- `words` uses `a`-`z` and `,`; `prefix` uses `a`-`z`
