# The Summon Rite

## Task
Write `can_summon(marks, target)`. Choose some numbers from the list `marks`. You may choose any of them, or none at all. Decide whether some choice of numbers adds up to exactly `target`. Return `1` if one does, and `0` if none does.

## Input
- `marks` (list of integers): the numbers you can choose from. They can be negative.
- `target` (integer): the total you want.

## Output
Return `1` if some choice of numbers adds up to `target`, or `0` otherwise.

## Notes
- Choosing no numbers is allowed. Its total is `0`, so a `target` of `0` always gives `1`.
- You can use each place in the list at most once.

## Examples
- `can_summon([1, 2, 3], 3)` returns `1`. Choosing just `3` works, and so does choosing `1` and `2`.
- `can_summon([2, 4, 6], 5)` returns `0`. Every total is even, so `5` can never be made.
- `can_summon([], 0)` returns `1`. Choosing nothing gives a total of `0`.

## Constraints
- `0 <= len(marks) <= 20`
- `-20 <= marks[i] <= 20`
- `-40 <= target <= 40`
