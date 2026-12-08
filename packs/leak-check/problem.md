# The Leak Check

## Task
You are given two lists of ID numbers, `train` and `test`. An ID overlaps when it appears in both lists. Write `leak_check(train, test)` and return how many different IDs overlap.

## Input
- `train` (list of integers): the training IDs. It may be empty. At most `24` items. Each is from `0` to `999`.
- `test` (list of integers): the test IDs. It may be empty. At most `24` items. Each is from `0` to `999`.

## Output
An integer: the number of different IDs that appear in both lists. It is `0` when the lists share nothing.

## Notes
- An ID that repeats inside one list counts once.
- Only the IDs matter. Their positions in the lists do not.

## Examples
- `leak_check([1, 2, 3], [3, 4])` returns `1`. Only `3` appears in both lists.
- `leak_check([1, 2], [3, 4])` returns `0`. The lists have no ID in common.
- `leak_check([], [1])` returns `0`. One list is empty, so nothing can be in both.

## Constraints
- `0 <= len(train), len(test) <= 24`, `0 <= ids <= 999`
