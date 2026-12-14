# The Stem Harvest

## Task
You are given some words written as one string, with a comma between the words. For each different word, find the longest other word in the list that is a proper prefix of it. A proper prefix is a word that the first word starts with and that is shorter than it. The depth of the word is the length of that prefix word, or `0` if there is none. Write `stem_depth_sum(words)` and return the sum of the depths of all the different words.

## Input
- `words` (string): words separated by commas. Only the letters `a` to `z` and commas. It may be empty. At most `40` characters.

## Output
An integer: the sum of the depths of the different words. It is `0` when there are no words.

## Notes
- An empty entry (two commas in a row, or a comma at either end) is not a word and is ignored.
- A word that appears several times is counted once.
- A word is never a prefix of itself.
- Only the longest prefix word counts for each word, not all of them.

## Examples
- `stem_depth_sum("car,cart,dog")` returns `3`. `car` and `dog` have no shorter word that they start with, so their depth is `0`. `cart` starts with `car`, so its depth is `3`.
- `stem_depth_sum("a,ab,abc")` returns `3`. `a` has depth `0`. `ab` starts with `a`, so its depth is `1`. `abc` starts with `a` and `ab`, and the longest is `ab`, so its depth is `2`. The total is `0 + 1 + 2`.
- `stem_depth_sum("cat,dog")` returns `0`. Neither word starts with the other, so both depths are `0`.

## Constraints
- `0 <= len(words) <= 40`
- `words` uses `a`-`z` and `,`
