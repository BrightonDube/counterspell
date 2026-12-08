# The Varied Fragment

## Task
You are given a string made of the letters `a`, `b`, `c` and `d`. A fragment is a part of the string made of letters that are next to each other. Write `shortest_varied(inscription)` and return the length of the shortest fragment that contains at least one `a`, one `b` and one `c`. Return `0` if no fragment does.

## Input
- `inscription` (string): only the letters `a`, `b`, `c` and `d`. It may be empty. At most `40` letters.

## Output
An integer: the length of the shortest fragment that contains `a`, `b` and `c`, or `0` if there is none.

## Notes
- A fragment may contain `d`. It counts toward the length but does not satisfy any of the three required letters.
- A fragment may contain more than one of each letter.

## Examples
- `shortest_varied("abc")` returns `3` ΓÇö the whole string is the only fragment that has all three letters.
- `shortest_varied("aabbc")` returns `4` ΓÇö the fragment `abbc` has all three letters. Shorter fragments such as `bbc` and `abb` each miss one letter.
- `shortest_varied("ddd")` returns `0` ΓÇö there is no `a`, `b` or `c`.

## Constraints
- `0 <= len(inscription) <= 40`
- Every letter is `a`, `b`, `c` or `d`.
