# The Three-Rune Windows

## Task
You are given a string that contains only the letters `a`, `b` and `c`. A substring is a part of the string made of letters that are next to each other. A substring is complete when it contains `a`, `b` and `c` at least once each. Write `count_varied(inscription)` and return how many complete substrings the string has.

## Input
- `inscription` (string): only the letters `a`, `b` and `c`. It may be empty. At most `40` letters.

## Output
An integer: the number of complete substrings. It is `0` when none is complete.

## Notes
- Substrings are counted by position. Two substrings at different places count separately, even if they show the same letters.
- A substring may contain more than one of each letter.

## Examples
- `count_varied("abc")` returns `1`. Only the whole string has all three letters.
- `count_varied("abcabc")` returns `10`. 4 complete substrings start at the first `a` (positions 1 to 3, 1 to 4, 1 to 5 and 1 to 6). 3 start at the first `b`, 2 start at the first `c`, and 1 starts at the second `a`. No substring starting later is complete.
- `count_varied("aaa")` returns `0`. There is no `b` or `c`.

## Constraints
- `0 <= len(inscription) <= 40`
- Only the letters `a`, `b` and `c` appear.
