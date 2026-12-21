# The Bead Run

## Task
You are given a string made only of the letters `a` and `b`. A run is a stretch of the same letter repeated with no other letter in between.

Write `longest_bead(strand)`. Return the length of the longest run in the string.

## Input
- `strand` (string): only the letters `a` and `b`. It may be empty. At most `40` letters.

## Output
An integer: the number of letters in the longest run. It is `0` when the string is empty.

## Notes
- A run must be unbroken. The letters `aaba` hold the runs `aa`, `b` and `a`, so the longest run has length `2`, not `3`.
- If two runs are equally long, the answer is that length.
- A string with one letter has one run of length `1`.

## Examples
- `longest_bead("aabbbab")` returns `3` — the runs are `aa`, `bbb`, `a` and `b`. The longest is `bbb`.
- `longest_bead("")` returns `0` — an empty string has no run.
- `longest_bead("ab")` returns `1` — the runs are `a` and `b`, both of length `1`.

## Constraints
- `0 <= len(strand) <= 40`
- Only the letters `a` and `b` appear.
