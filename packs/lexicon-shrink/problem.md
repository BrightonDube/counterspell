# The Lexicon Shrink

## Task
You are given some words written as one string, with a comma between the words. A word is a prefix of another word when the other word starts with it and is longer. For example, `car` is a prefix of `cart`. Remove every word that is a prefix of another word. Write `shrunk_count(words)` and return how many different words are left.

## Input
- `words` (string): words separated by commas. Only the letters `a` to `z` and commas. It may be empty. At most `40` characters.

## Output
An integer: the number of different words that are not a prefix of any other word. It is `0` when there are no words.

## Notes
- An empty entry (two commas in a row, or a comma at either end) is not a word and is ignored.
- A word that repeats counts once.
- A word is not a prefix of itself, so two copies of the same word do not remove each other.

## Examples
- `shrunk_count("car,cart,dog")` returns `2`. `car` is a prefix of `cart`, so it is removed. `cart` and `dog` are left.
- `shrunk_count("a,ab,abc")` returns `1`. `a` is a prefix of `ab` and `abc`, and `ab` is a prefix of `abc`. Only `abc` is left.
- `shrunk_count("")` returns `0`. There are no words.

## Constraints
- `0 <= len(words) <= 40`
- `words` uses `a`-`z` and `,`
