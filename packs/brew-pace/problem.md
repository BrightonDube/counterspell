# The Brew Pace

## Task
You have a row of jobs. Job `i` has a size `brews[i]`. You pick one whole number `pace`. At that pace, job `i` takes `ceil(brews[i] / pace)` hours. `ceil` means rounding up to the next whole number, so a job of size `7` at pace `3` takes `ceil(7 / 3) = 3` hours. The jobs are done one after another, so the total time is the sum of the hours of all jobs. Find the lowest pace for which the total time is at most `hours`.

Write `min_pace(brews, hours)`. Return that lowest pace.

## Input
- `brews` (list of integers): the size of each job. It has at least `1` and at most `40` items, and `1 <= brews[i] <= 99`.
- `hours` (integer): the time limit. `1 <= hours <= 4000`.

## Output
An integer: the lowest whole-number pace, at least `1`, for which `ceil(brews[0] / pace) + ceil(brews[1] / pace) + ...` is at most `hours`.

## Notes
- A higher pace never makes the total time longer, so if a pace works, every higher pace works too.
- A pace equal to the largest job size makes every job take `1` hour. A pace higher than that never helps.
- Some tests have a time limit that no pace can meet, because every job takes at least `1` hour and `hours` is less than the number of jobs. In that case, return the largest job size, `max(brews)`.

## Examples
- `min_pace([3, 6, 7], 9)` returns `2` — at pace `2` the jobs take `2 + 3 + 4 = 9` hours, which fits. At pace `1` they take `3 + 6 + 7 = 16` hours.
- `min_pace([1, 1, 1], 3)` returns `1` — at pace `1` each job takes `1` hour, so the total is `3`.
- `min_pace([9, 9], 2)` returns `9` — each job needs `1` hour, so the pace must be `9`. At pace `8` each job takes `2` hours, so the total is `4`.

## Constraints
- `1 <= len(brews) <= 40`
- `1 <= brews[i] <= 99`
- `1 <= hours <= 4000`
