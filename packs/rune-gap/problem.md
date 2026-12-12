# The Rune Gap

## Task
Write `gap_count(marks, cap)`. A satchel can hold runes as long as the numbers on them add up to at most `cap`. Count how many different groups of runes fit in the satchel. The empty group (no runes) counts.

## Input
- `marks` (list of integers): the number on each rune.
- `cap` (integer): the largest total the satchel can hold.

## Output
Return the number of groups of runes whose numbers add up to `cap` or less.

## Notes
- Runes are told apart by their place in the list, not by their value. Two runes with the same number at different places are different runes, so choosing one or the other makes a different group.
- The empty group always fits, so the answer is never less than `1`.

## Examples
- `gap_count([1, 2, 3], 4)` returns `6`. The groups that fit are `{}`, `{1}`, `{2}`, `{3}`, `{1, 2}` and `{1, 3}`.
- `gap_count([], 0)` returns `1`. Only the empty group exists, and it fits.
- `gap_count([5, 5], 4)` returns `1`. Every rune is too heavy, so only the empty group fits.

## Constraints
- `0 <= len(marks) <= 20`
- `0 <= marks[i] <= 20`
- `0 <= cap <= 60`
