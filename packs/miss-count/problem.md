# The Miss Count

## Task
A small cache has `c` slots, numbered `0` to `c - 1`. Each slot can hold one tag, and all slots start empty. A number `m` arrives and goes to slot `m % c`, which is the remainder when `m` is divided by `c`. Its tag is `m // c`, the whole part of that division. If the slot already holds the tag, the number is a hit. Otherwise it is a miss, and the slot now holds the new tag. Write `miss_count(marks, c)` and return the number of misses.

## Input
- `marks` (list of integers): the numbers, in the order they arrive. It may be empty. At most `24` items. Each is from `0` to `60`.
- `c` (integer): the number of slots. `1 <= c <= 8`.

## Output
An integer: the number of arriving numbers that are misses.

## Notes
- An empty slot always causes a miss.
- A hit does not change the slot. A miss replaces the tag in the slot.
- With `c` equal to `1`, every number goes to slot `0`, and its tag is the number itself.

## Examples
- `miss_count([0, 1, 0, 4, 0], 2)` returns `4`. `0` goes to slot `0` with tag `0`, an empty slot, so it is a miss. `1` goes to slot `1` with tag `0`, also a miss. The next `0` finds tag `0` in slot `0`, a hit. `4` goes to slot `0` with tag `2`, which is different, so it is a miss and replaces tag `0`. The last `0` finds tag `2` in slot `0`, a miss.
- `miss_count([], 4)` returns `0`. No numbers arrive.
- `miss_count([0, 0, 0], 1)` returns `1`. The first `0` is a miss on an empty slot. The next two find the same tag and are hits.

## Constraints
- `0 <= len(marks) <= 24` with `0 <= mark <= 60`, `1 <= c <= 8`
