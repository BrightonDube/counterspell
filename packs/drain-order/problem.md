# The Drain Order

## Task
You have a list of events. Each event has an urgency and an id, and they are written one after another in a flat list: `events[2i]` is the urgency of event `i`, and `events[2i+1]` is its id. A queue always takes out the event with the lowest urgency number first. If two events have the same urgency, it takes the one with the lower id first. Write `drain_order(events)` and return the ids in the order they are taken out.

## Input
- `events` (list of integers): the events as pairs `urgency, id`, one pair after another. It may be empty. At most `40` items. Each is from `0` to `99`.

## Output
A list of integers: the ids, in the order the events are taken out. It is an empty list for an empty input.

## Notes
- If the list ends with a value that has no partner, ignore it.
- Lower urgency comes first.
- If urgencies are equal, the lower id comes first. The order the events were written in does not matter.

## Examples
- `drain_order([3, 10, 1, 20, 2, 30])` returns `[20, 30, 10]` ; the events are (urgency `3`, id `10`), (urgency `1`, id `20`) and (urgency `2`, id `30`). Taken in order of urgency `1`, `2`, `3`, the ids are `20`, `30`, `10`.
- `drain_order([5, 42, 5, 7])` returns `[7, 42]` ; both events have urgency `5`. The tie goes to the lower id, `7`, then `42`.
- `drain_order([])` returns `[]` ; there are no events.

## Constraints
- `0 <= len(events) <= 40`; `0 <= events[i] <= 99`
