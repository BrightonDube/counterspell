# The Scrawl Edit

## Task
You may change a string by one letter at a time. A change is one of these: replace one letter with another letter, delete one letter, or insert one letter. Write `edit_toll(first, second)` and return the fewest changes needed to turn `first` into `second`.

## Input
- `first` (string): only the letters `a` to `z`. It may be empty. At most `20` letters.
- `second` (string): only the letters `a` to `z`. It may be empty. At most `20` letters.

## Output
An integer: the fewest changes needed. It is `0` when the strings are equal.

## Notes
- Each of the three kinds of change counts as one.
- Turning an empty string into another string takes one insert for each letter. Turning a string into an empty one takes one delete for each letter.

## Examples
- `edit_toll("flame", "frame")` returns `1`. Replace `l` with `r`.
- `edit_toll("ember", "embers")` returns `1`. Insert `s` at the end.
- `edit_toll("kitten", "sitting")` returns `3`. Replace `k` with `s`, replace `e` with `i`, and insert `g` at the end. Fewer than three changes is not enough.

## Constraints
- `0 <= len(first), len(second) <= 20`
