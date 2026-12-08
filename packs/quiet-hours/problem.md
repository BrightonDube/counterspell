# The Quiet Hours

## Task
You are given a list of hourly readings and a number `quota`. A stretch is three readings in a row. A stretch is quiet when its three readings add up to at most `quota`. Write `quiet_windows(readings, quota)` and return how many stretches are quiet.

## Input
- `readings` (list of integers): one reading per hour. It may be empty. At most `40` items. Each is from `0` to `99`.
- `quota` (integer): the most a quiet stretch may add up to. `0 <= quota <= 300`.

## Output
An integer: the number of stretches of three readings in a row whose total is at most `quota`. It is `0` when there are fewer than three readings.

## Notes
- A total equal to `quota` is quiet.
- Stretches may overlap. A list of `n` readings has `n - 2` stretches when `n >= 3`.

## Examples
- `quiet_windows([1, 2, 3, 4, 5], 6)` returns `1`. The stretches add up to `6`, `9` and `12`. Only the first is at most `6`.
- `quiet_windows([0, 0, 0], 0)` returns `1`. The only stretch adds up to `0`, which equals the quota.
- `quiet_windows([5, 5], 10)` returns `0`. Two readings cannot make a stretch of three.

## Constraints
- `0 <= len(readings) <= 40`
- `0 <= readings[i] <= 99`
- `0 <= quota <= 300`
