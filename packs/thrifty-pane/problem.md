# The Thrifty Pane

## Task
You are given a string that contains only the letters `a`, `b` and `c`. A substring is a part of the string made of letters that are next to each other. A substring is thrifty when it contains at most two different letters. Write `longest_thrifty(pane)` and return the length of the longest thrifty substring.

## Input
- `pane` (string): only the letters `a`, `b` and `c`. It may be empty. At most `40` letters.

## Output
An integer: the length of the longest substring with at most two different letters. It is `0` for an empty string.

## Notes
- A substring with only one kind of letter is thrifty.
- The substring has to be unbroken. You may not skip letters.

## Examples
- `longest_thrifty("aabcc")` returns `3`. Both `aab` and `bcc` have two different letters. The whole string has three, so it is too long.
- `longest_thrifty("aaa")` returns `3`. One kind of letter is always allowed, so the whole string works.
- `longest_thrifty("abcabc")` returns `2`. Every three letters in a row show all three kinds, so the longest allowed substring has two letters.

## Constraints
- `0 <= len(pane) <= 40`
- Only the letters `a`, `b` and `c` appear.
