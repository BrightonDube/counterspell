# The Retry Dedup

## Task
A server receives messages. When a message is retried, the same message arrives again. The log has one row per arrival. Each row is `[seq, id]`: `seq` is a number that goes with the arrival, and `id` is the id of the message. A retry has the same `id` as the first try.

Write `retry_dedup(log)`. Return how many different ids appear in the log.

## Input
- `log` (list of lists of integers): the log, one row per arrival. It may be empty. Every row has exactly two numbers, `[seq, id]`. `0 <= seq <= 900` and `0 <= id <= 900`. There are at most `30` rows.

## Output
An integer: the number of different `id` values in the log. It is `0` when the log is empty.

## Notes
- Only `id` decides whether two rows are the same message. Rows with the same `id` count once, whatever their `seq` values are.
- `seq` values can repeat and can be out of order. Do not use `seq` to count.
- The id `0` is an ordinary id and counts like any other.

## Examples
- `retry_dedup([[1, 5], [2, 5], [3, 7]])` returns `2` — the ids are `5`, `5` and `7`. There are two different ids.
- `retry_dedup([])` returns `0` — the log is empty, so there are no ids.
- `retry_dedup([[0, 4], [1, 4], [2, 4]])` returns `1` — all three rows have the id `4`.

## Constraints
- `0 <= len(log) <= 30`
- every row has exactly `2` numbers: `[seq, id]`
- `0 <= seq <= 900` and `0 <= id <= 900`
