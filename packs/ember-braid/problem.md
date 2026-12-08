# The Ember Braid

## Task
Write `braid_ways(text, first, second)` to check whether `text` can be made by taking letters from `first` and `second`. At each step, take the next unused letter from either string. You must use every letter exactly once and keep the order of letters within each source string.

## Input
- `text` (string): the result to check.
- `first` (string): the first source.
- `second` (string): the second source.

## Output
Return `1` if the result is possible, or `0` otherwise. A length mismatch always returns `0`.

## Examples
- `braid_ways("aabbcc", "abc", "abc")` returns `1`. Take one `a` from each source, then one `b` from each, then one `c` from each.
- `braid_ways("aab", "a", "ab")` returns `1`. Take the first `a` from `first`, then take both letters of `second`.
- `braid_ways("ab", "b", "a")` returns `1`. Take `a` from `second`, then `b` from `first`.

## Constraints
- `0 <= len(text) <= 12`
- `0 <= len(first), len(second) <= 6`
- All letters are lowercase ASCII from `a` to `z`.
