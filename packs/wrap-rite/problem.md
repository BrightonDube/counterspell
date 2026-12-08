# The Wrap Rite

## Task
A ring holds at most `b` marks. Marks arrive one at a time. If the arriving mark is already in the ring, nothing changes. If it is not, it is added. When the ring is full and a new mark arrives, the mark that was added earliest is removed first. That removal is called an eviction. Write `wrap_rite(marks, b)` and return how many evictions happen.

## Input
- `marks` (list of integers): the marks, in the order they arrive. It may be empty. At most `24` items. Each is from `0` to `30`.
- `b` (integer): how many marks the ring holds. `1 <= b <= 8`.

## Output
An integer: the number of evictions, which is the number of arrivals that are not in the ring when the ring is full.

## Notes
- The ring starts empty. There is no eviction until it is full. A new mark placed in a free slot does not count, even though it was not already in the ring.
- A mark that is already in the ring does not change the order. It does not become newer.
- The mark that is removed is the one that was added earliest.

## Examples
- `wrap_rite([0, 1, 2, 1, 3], 2)` returns `2` ; `0` and `1` fill the ring. `2` arrives, the ring is full, and `0` was added first, so it is evicted. `1` is already in the ring. `3` arrives, and `1` is now the oldest, so it is evicted.
- `wrap_rite([0, 1, 0, 1], 2)` returns `0` ; `0` and `1` fill the ring. The later `0` and `1` are already in the ring, so nothing is evicted.
- `wrap_rite([], 4)` returns `0` ; no marks arrive.

## Constraints
- `0 <= len(marks) <= 24` with `0 <= mark <= 30`, `1 <= b <= 8`
