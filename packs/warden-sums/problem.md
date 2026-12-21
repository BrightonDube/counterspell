# The Warden's Sums

## Task
You are given a list of integers, called readings, and an integer `quota`. A run is a part of the list made of readings that are next to each other. A run is ritual when its readings add up to exactly `quota`. Write `ritual_spans(readings, quota)` and return how many ritual runs there are.

## Input
- `readings` (list of integers): the readings. It may be empty. At most `50` items. Each is from `-50` to `50`.
- `quota` (integer): the sum to look for. `-500 <= quota <= 500`.

## Output
An integer: the number of runs whose readings add up to `quota`. It is `0` for an empty list.

## Notes
- Readings can be negative or zero, so a long run can reach the quota, leave it, and reach it again.
- Runs are counted by position. Two runs in different places count separately, even if they show the same numbers.
- A run has at least one reading.

## Examples
- `ritual_spans([1, -1, 1, -1], 0)` returns `4`. The runs that add to `0` are readings 1 to 2, 2 to 3, 3 to 4, and all four together.
- `ritual_spans([2, 0, 2], 4)` returns `1`. Only the whole list adds up to `4`. Every shorter run adds up to `2` or less.
- `ritual_spans([3, 3], 3)` returns `2`. The first reading alone and the second reading alone each add up to `3`. Together they add up to `6`.

## Constraints
- `0 <= len(readings) <= 50`
- `-50 <= readings[i] <= 50`
- `-500 <= quota <= 500`
