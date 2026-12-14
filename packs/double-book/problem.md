# The Double Book

## Task
You are given a list of bookings. Booking `[a, b]` uses a room from time `a` to time `b`, and it uses the room at both `a` and `b`. Two bookings that are both active at the same time need two different rooms.

Write `room_count(spans)`. Return the fewest rooms that are enough for all the bookings. This is the largest number of bookings that are active at the same time.

## Input
- `spans` (list of pairs of integers): each item is `[a, b]`, the start time and the end time of one booking. `0 <= a <= 100` and `0 <= b <= 100`. It may be empty. At most `20` items.

## Output
An integer: the fewest rooms needed. It is `0` when there are no bookings.

## Notes
- A booking that ends at time `m` still uses its room at time `m`. A booking that starts at time `m` needs a room at time `m`. So `[0, 1]` and `[1, 2]` need `2` rooms.
- The exact method, step by step:
  1. For each booking `[a, b]`, make a start event at time `a` that adds `1`, and an end event at time `b` that subtracts `1`.
  2. Sort all events by time. If two events have the same time, put the start events first.
  3. Go through the events in order with a running total that begins at `0`. Add or subtract at each event.
  4. The answer is the highest value that the running total reaches. It is `0` if there are no events.
- When every booking has `a <= b`, this gives the largest number of bookings active at one time.
- A booking with `a > b` is not in order. The method still applies. Its end event comes before its start event, so it lowers the running total in between.

## Examples
- `room_count([[0, 1], [1, 2]])` returns `2` — both bookings are active at time `1`, so they need two rooms.
- `room_count([[0, 1], [2, 3]])` returns `1` — the bookings never overlap, so one room is enough.
- `room_count([[0, 4], [1, 2], [2, 3], [3, 4]])` returns `3` — at time `2` the bookings `[0, 4]`, `[1, 2]` and `[2, 3]` are all active.

## Constraints
- `0 <= len(spans) <= 20`
- Each item of `spans` is a pair `[a, b]` with `0 <= a <= 100` and `0 <= b <= 100`.
