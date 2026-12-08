# The Calm Spell

## Task
You are given a string made of the characters `a`, `b` and `#`. The `#` characters cut the string into parts. A part is a stretch of `a` and `b` letters with no `#` inside it.

Write `longest_calm(chant)`. Return the length of the longest part.

## Input
- `chant` (string): only the characters `a`, `b` and `#`. It may be empty. At most `40` characters.

## Output
An integer: the number of characters in the longest part. It is `0` when there is no letter at all, for example when the string is empty or only has `#` characters.

## Notes
- A part ends at a `#`, or at the end of the string. A new part starts after the `#`.
- Two `#` characters next to each other have an empty part between them. An empty part has length `0`.
- If two parts are equally long, the answer is that length.

## Examples
- `longest_calm("ab##ba")` returns `2` — the parts are `ab`, an empty part and `ba`. The longest has `2` letters.
- `longest_calm("###")` returns `0` — there are no letters, so every part is empty.
- `longest_calm("ababa")` returns `5` — there is no `#`, so the whole string is one part of `5` letters.

## Constraints
- `0 <= len(chant) <= 40`
- Only the characters `a`, `b` and `#` appear.
