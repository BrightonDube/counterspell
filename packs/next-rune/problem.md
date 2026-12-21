# The Next Rune

## Task
You are given a list of words written as one string, with commas between the words, and a prefix. A word completes the prefix when it starts with the prefix and is longer than it. Each completing word has one letter right after the prefix. Write `next_letters(words, prefix)` and return how many different letters come right after the prefix.

## Input
- `words` (string): words separated by commas. Only the letters `a` to `z` and commas. It may be empty. At most `40` characters in total.
- `prefix` (string): only the letters `a` to `z`. It may be empty. At most `12` letters.

## Output
An integer: the number of different letters that come right after the prefix in a completing word. It is `0` when no word completes the prefix.

## Notes
- Empty entries (two commas in a row, or a comma at either end) are not words and are ignored.
- A word equal to the prefix has no letter after it, so it adds nothing.
- The prefix must be at the start of the word. A word that has the prefix in the middle or at the end does not count.
- Words may repeat. Repeats do not change the answer, because each different letter is counted once.
- If the prefix is empty, every non-empty word completes it, and the letter after the prefix is the word's first letter.

## Examples
- `next_letters("cat,car,cow,dog", "ca")` returns `2` ΓÇö `cat` and `car` start with `ca`, and the letters after it are `t` and `r`. `cow` and `dog` do not start with `ca`.
- `next_letters("cat,car,cow,dog", "d")` returns `1` ΓÇö only `dog` starts with `d`, and the letter after it is `o`.
- `next_letters("cat,dog", "x")` returns `0` ΓÇö no word starts with `x`.

## Constraints
- `0 <= len(words) <= 40` and `0 <= len(prefix) <= 12`
- `words` uses `a` to `z` and `,`. `prefix` uses `a` to `z`.
