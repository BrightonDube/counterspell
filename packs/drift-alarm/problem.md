# The Drift Alarm

## Task
You are given a list of numbers (one reading per hour) and a window size `width`. For each hour, look at the `width` readings just before it. The hour is an alarm if its reading is strictly bigger than every one of those `width` readings.

Write `drift_alarms(readings, width)`. Return how many hours are alarms.

## Input
- `readings` (list of integers): the readings, one per hour, in order. `0 <= readings[i] <= 99`. It may be empty. At most `40` items.
- `width` (integer): how many earlier readings to look at. `1 <= width <= 40`.

## Output
An integer: the number of alarm hours. It is `0` when no hour is an alarm, including when `readings` is empty.

## Notes
- Strictly bigger means a reading that only equals the biggest earlier reading is not an alarm.
- An hour is only a candidate if it has `width` readings before it. The first `width` hours can never be alarms.
- The window holds only earlier readings. It does not include the current hour.
- `width` can be bigger than the number of readings. Then there is no alarm.

## Examples
- `drift_alarms([1, 3, 2, 5], 1)` returns `2` — with `width = 1` each reading is compared with the one before. `3` beats `1` and `5` beats `2`. `2` does not beat `3`.
- `drift_alarms([2, 2, 2], 2)` returns `0` — the last `2` only equals the biggest of the two readings before it, so it is not an alarm.
- `drift_alarms([5, 1, 2, 3], 3)` returns `0` — only the last hour has `3` readings before it. Its reading `3` is not bigger than `5`.

## Constraints
- `0 <= len(readings) <= 40`
- `0 <= readings[i] <= 99`
- `1 <= width <= 40`
