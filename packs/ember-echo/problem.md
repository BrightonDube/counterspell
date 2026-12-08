# The Ember Echo

## Task
Two scraps carry fragments of the same spell. Find the longest sequence of letters that appears in both.

Implement `echo_len(first, second)`. You may skip letters in either string, but you must keep the remaining letters in their original order.

## Input
- `first` and `second`: strings of lowercase English letters (`a` to `z`).

## Output
Return the length of the longest shared sequence. If either string is empty, return `0`.

## Examples
- `echo_len("abcde", "ace")` returns `3`: both strings contain `a`, `c`, and `e` in that order.
- `echo_len("rune", "ember")` returns `1`: either `r` or `e` works, but they appear in opposite orders.
- `echo_len("", "abc")` returns `0`: the empty string has no letters to match.

## Constraints
- `0 <= len(first), len(second) <= 20`
