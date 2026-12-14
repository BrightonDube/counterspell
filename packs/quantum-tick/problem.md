# The Quantum Tick

## Task
A processor runs jobs, one at a time. Each job has an arrival time and a number of ticks it needs (its burst). The processor keeps a queue of jobs that have arrived. It takes the job at the front and runs it for at most `q` ticks. If the job still needs more ticks, it goes to the back of the queue. A job that arrives while another job is running joins the queue before the running job goes back. Write `quantum_tick(jobs, q)` and return the sum of the times at which the jobs finish.

## Input
- `jobs` (list of pairs of integers): each item is `[arrival, burst]`. It may be empty. At most `12` items. Each number is from `0` to `60`.
- `q` (integer): the most ticks a job runs before it goes back. `1 <= q <= 8`.

## Output
An integer: the sum of the finish times of all jobs. The clock starts at `0`, and a finish time is the clock value when the job completes. It is `0` for an empty list.

## Notes
- Jobs with the same arrival time join the queue in their listed order.
- If the queue is empty and no job has arrived yet, the clock jumps to the next arrival.
- A job that arrives at the same time a slice ends joins the queue before the job that just ran goes back.
- A job with a burst of zero still waits its turn. It finishes as soon as it reaches the front.

## Examples
- `quantum_tick([[0, 5], [1, 4], [2, 3]], 2)` returns `33`. Call the jobs A, B and C in listed order. The slices run A, B, C, A, B, C, A. B finishes at `10`, C at `11`, and A at `12`; the sum is `33`.
- `quantum_tick([], 2)` returns `0`. There are no jobs.
- `quantum_tick([[5, 2], [5, 0]], 3)` returns `14`. The clock jumps to `5`. Both jobs arrive then, so they run in listed order. The first runs for two ticks. The second has no work, but still waits its turn. Both finish at `7`.
- `quantum_tick([[0, 3], [2, 2]], 2)` returns `9`. The second job arrives at the end of the first slice. It goes first and finishes at `4`; the first job finishes at `5`.

## Constraints
- `0 <= len(jobs) <= 12` rows of `[arrival, burst]` with `0 <= arrival, burst <= 60`
- `1 <= q <= 8`
