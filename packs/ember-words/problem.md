# The Ember Words

## Task
You are given a string `text` and a list of words written as one string, with commas between the words. Decide whether `text` can be cut into pieces so that every piece is one of the words. A word can be used as many times as you like. Write `word_break(text, lexicon)` and return `1` if this is possible, otherwise `0`.

## Input
- `text` (string): only the letters `a` to `z`. It may be empty. At most `60` letters.
- `lexicon` (string): words separated by commas, with no spaces. Only the letters `a` to `z` and commas. It may be empty. At most `200` characters.

## Output
`1` if `text` can be cut into words from the list, otherwise `0`.

## Notes
- The pieces must cover all of `text`, in order, with no letters left over.
- Words may be reused.
- The answer is `1` or `0`. It does not count the number of ways.
- An empty `text` can be cut into no pieces, so its answer is `1`.

- Ignore empty entries between or beside commas in the word list.

## Examples
- `word_break("candlelight", "candle,light")` returns `1`. `candle` then `light` covers the whole text.
- `word_break("catsandog", "cats,dog,sand,and,cat")` returns `0`. The text can begin with `cat` then `sand`, or with `cats` then `and`. Both leave `og`, which is not a word. The word `dog` needs the `d`, which `sand` and `and` have already used.
- `word_break("aab", "a,ab")` returns `1`. `a` then `ab` covers the whole text.
- `word_break("defg", "de,def,fg")` returns `1`. Taking the longer `def` leaves `g`, which is not in the list. Choose `de` then `fg` instead.

## Constraints
- `0 <= len(text) <= 60`; `0 <= len(lexicon) <= 200` characters; the lexicon uses only lowercase letters and commas
