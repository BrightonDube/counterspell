# The Stale Tally

## Task
You are given two lists of version numbers. `seen[i]` is the current version of seat `i`, and `queued[i]` is the version that the event for seat `i` saw. An event is stale when its version is different from the seat's current version. Write `stale_count(seen, queued)` and return how many events are stale.

## Input
- `seen` (list of integers): the current version of each seat. It may be empty. At most `40` items. Each is from `0` to `99`.
- `queued` (list of integers): the version that the event for each seat saw, in the same seat order. It may be empty. At most `40` items. Each is from `0` to `99`.

## Output
An integer: the number of shared positions where `queued[i]` is different from `seen[i]`.

## Notes
- Compare only positions that exist in both lists. Ignore any extra entries at the end of either list.
- An event is fresh only when its version is exactly equal to the current one. Any difference makes it stale.

## Examples
- `stale_count([1, 2, 3], [1, 5, 3])` returns `1`. Seat `1` has current version `2`, but its event saw `5`. The other two seats match.
- `stale_count([1, 1, 1], [1, 1, 1])` returns `0`. Every event saw the current version.
- `stale_count([], [])` returns `0`. There are no seats.

## Constraints
- `0 <= len(seen), len(queued) <= 40`, `0 <= seen[i], queued[i] <= 99`
