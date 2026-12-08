# The Deadline Dial

## Task
You have a list of jobs. Each job has a deadline and a duration, and they are written one after another in a flat list: `slots[2i]` is the deadline of job `i`, and `slots[2i+1]` is its duration. You do one job at a time, starting at time `0`. Once a job starts, it runs until it is finished. A job is on time when it finishes at or before its deadline. You may skip jobs. Write `dial_count(slots)` and return the largest number of jobs you can finish on time.

## Input
- `slots` (list of integers): the jobs as pairs `deadline, duration`, one pair after another. It may be empty. At most `40` items. Each is from `0` to `99`.

## Output
An integer: the largest number of jobs that can all be finished on time. It is `0` for an empty list.

## Notes
- If the list ends with a value that has no partner, ignore it.
- You choose which jobs to do and in what order.
- A job that finishes exactly at its deadline is on time.
- Only the jobs you do count. Jobs you skip use no time.

## Examples
- `dial_count([2, 1, 2, 2, 1, 3])` returns `1` ; the jobs are (deadline `2`, duration `1`), (deadline `2`, duration `2`) and (deadline `1`, duration `3`). The third job needs `3` ticks but its deadline is `1`, so it can never be on time. The first two together need `3` ticks, which is more than the deadline `2`. So only one job can be done.
- `dial_count([3, 1, 3, 2, 2, 2])` returns `2` ; do the job (deadline `2`, duration `2`) first, finishing at time `2`. Then do the job (deadline `3`, duration `1`), finishing at time `3`. All three jobs need `5` ticks, and the latest deadline is `3`, so a third job is not possible.
- `dial_count([])` returns `0` ; there are no jobs.

## Constraints
- `0 <= len(slots) <= 40`; `0 <= slots[i] <= 99`
