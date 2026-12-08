# The Burst Rite

## Task
One machine does jobs, one job at a time. Each job has an arrival time (when it is ready) and a length (how long it takes). The machine does jobs in order of arrival. It never stops a job halfway. A job waits from its arrival until the machine starts it.

Write `burst_rite(jobs)`. Return the total waiting time of all the jobs added together.

## Input
- `jobs` (list of lists of integers): each inner list is `[arrival, length]`. Both numbers are from `0` to `60`. The list may be empty. At most `16` jobs.

## Output
An integer: the sum, over all jobs, of (start time − arrival time). It is `0` for an empty list.

## Notes
- The machine takes the job with the earliest arrival first. If two jobs have the same arrival, the one listed first goes first.
- The machine starts at time `0`. A job starts at the later of two times: its arrival time, and the time the machine finishes the job before it.
- If the machine is free when a job arrives, the job starts at once and waits `0`.
- A job that starts at time `s` and has length `n` ends at time `s + n`. A job of length `0` ends the moment it starts.

## Examples
- `burst_rite([[1, 4], [0, 2], [2, 3]])` returns `5` — by arrival the order is `[0, 2]`, `[1, 4]`, `[2, 3]`. They start at `0`, `2` and `6`, so they wait `0`, `1` and `4`. The total is `5`.
- `burst_rite([])` returns `0` — there are no jobs, so nothing waits.
- `burst_rite([[0, 5]])` returns `0` — the job arrives at `0` and starts at `0`, so it does not wait.

## Constraints
- `0 <= len(jobs) <= 16`
- Each job is a list of exactly `2` numbers, `[arrival, length]`, with `0 <= arrival <= 60` and `0 <= length <= 60`.
