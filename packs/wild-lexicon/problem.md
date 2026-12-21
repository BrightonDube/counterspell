# The Wild Lexicon

## Task
You are given some words written as one string, with a comma between the words, and a search pattern. The pattern is made of letters and the character `*`. A `*` stands for any run of letters, and the run can be empty. Every other letter in the pattern must match the same letter in the word, in order. The pattern must match the whole word, from its first letter to its last. Write `count_matches(words, pattern)` and return how many different words the pattern matches.

## Input
- `words` (string): words separated by commas. Only the letters `a` to `z` and commas. It may be empty. At most `40` characters.
- `pattern` (string): only the letters `a` to `z` and `*`. It may be empty. At most `12` characters.

## Output
An integer: the number of different words that match the pattern. It is `0` when none match.

## Notes
- An empty entry (two commas in a row, or a comma at either end) is not a word and is ignored.
- A word that appears several times is counted once.
- The pattern must match the whole word. `c` does not match `cat`, but `c*` does.
- A pattern made of only `*` matches every word.

## Examples
- `count_matches("cat,cart,cog", "c*")` returns `3` ; each word starts with `c`, and the `*` takes the rest of the word.
- `count_matches("cat,cart,dog", "c*t")` returns `2` ; in `cat` the `*` stands for `a`, and in `cart` it stands for `ar`. `dog` does not start with `c`.
- `count_matches("cat,dog", "d*g")` returns `1` ; `dog` starts with `d` and ends with `g`, and the `*` stands for `o`. `cat` does not match.

## Constraints
- `0 <= len(words) <= 40`, `0 <= len(pattern) <= 12`
- `words` uses `a`-`z` and `,`; `pattern` uses `a`-`z` and `*`
