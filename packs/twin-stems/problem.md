# The Twin Stems

## Task
You are given some words written as one string, with a comma between the words. A word is a proper prefix of another word when the other word starts with it and is longer. For example, `car` is a proper prefix of `cart`. Write `prefix_pairs(words)` and return how many pairs of different words have one word as a proper prefix of the other.

## Input
- `words` (string): words separated by commas. Only the letters `a` to `z` and commas. It may be empty. At most `40` characters.

## Output
An integer: the number of pairs of different words in which one is a proper prefix of the other. It is `0` when there is no such pair.

## Notes
- An empty entry (two commas in a row, or a comma at either end) is not a word and is ignored.
- A word that appears several times is counted once.
- A pair has no order. `cat` with `cart` is one pair.
- A word is never a pair with itself.

## Examples
- `prefix_pairs("car,cart,dog")` returns `1` ; `car` is a proper prefix of `cart`. `dog` is not a prefix of anything and nothing is a prefix of it.
- `prefix_pairs("a,ab,abc")` returns `3` ; the pairs are `a` with `ab`, `a` with `abc`, and `ab` with `abc`.
- `prefix_pairs("cat,dog")` returns `0` ; neither word starts with the other.

## Constraints
- `0 <= len(words) <= 40`
- `words` uses `a`-`z` and `,`
