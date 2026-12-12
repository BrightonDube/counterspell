# The Longest Run

## Task
Write `longest_run(text)`. A run is a group of the same letter written one after another, with no other letter between them. Return the length of the longest run in `text`.

## Input
- `text` (string): made only of the letters `a`, `b` and `c`. It can be empty.

## Output
Return the length of the longest run as an integer. If `text` is empty, return `0`.

## Notes
- The same letter in two different places is two different runs, because other letters sit between them. They are not added together.
- The longest run can be at the end of the text.

## Examples
- `longest_run("aabbbc")` returns `3`. The three `b` letters in a row are the longest run.
- `longest_run("abab")` returns `1`. No letter is next to the same letter.
- `longest_run("")` returns `0`. An empty text has no letters.

## Constraints
- `0 <= len(text) <= 40`
- Each letter of `text` is `a`, `b` or `c`.
