# The Triad Rite

## Task
You are given a list of numbers, sorted from smallest to largest, and a target number `quota`. A triad is a group of three numbers taken from three different positions in the list.

Write `triads_at_quota(marks, quota)`. Return how many triads add up to `quota`.

## Input
- `marks` (list of integers): the numbers, in order from smallest to largest. Equal numbers may appear next to each other. Each is from `0` to `30`. It may be empty. At most `40` numbers.
- `quota` (integer): the target sum. `0 <= quota <= 90`.

## Output
An integer: the number of triads whose three numbers add up to `quota`. It is `0` when the list has fewer than three numbers.

## Notes
- Triads are told apart by position, not by value. If the list is `[5, 5, 5]`, the first `5` with the second `5` and the third `5` is one triad. Two triads that use the same numbers at different positions are two triads.
- The order inside a triad does not matter. Count each group of three positions once.

## Examples
- `triads_at_quota([2, 2, 2, 2], 6)` returns `4` — any three of the four positions add up to `6`. There are 4 ways to choose which one position to leave out.
- `triads_at_quota([1, 2, 3], 6)` returns `1` — the list has only one group of three, and `1 + 2 + 3 = 6`.
- `triads_at_quota([0, 5, 10], 14)` returns `0` — the only group of three adds up to `15`, not `14`.

## Constraints
- `0 <= len(marks) <= 40`
- Each number in `marks` is from `0` to `30`, and `marks` is sorted from smallest to largest.
- `0 <= quota <= 90`
