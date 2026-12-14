# The Gale Peaks

## Task
Write `gale_peaks(readings, width)` to find the maximum of every group of `width` consecutive readings. Start with the first full group, then move its start one position at a time.

## Input
- `readings` (list of integers): the readings in order.
- `width` (integer): the number of readings per group.

## Output
Return the maxima in group order. If the list contains fewer than `width` readings, return an empty list.

## Examples
- `gale_peaks([2, 1, 3, 4], 2)` returns `[2, 3, 4]`. The groups are `[2, 1]`, `[1, 3]` and `[3, 4]`.
- `gale_peaks([1, 2], 3)` returns `[]`. There are too few readings for a full group.
- `gale_peaks([5], 1)` returns `[5]`. The only reading is the maximum of its own group.

## Constraints
- `0 <= len(readings) <= 40`
- `0 <= readings[i] <= 99`
- `1 <= width <= 40`
