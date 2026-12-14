# The Chunk Toll

## Task
You are given a list `tokens`. Cut it into chunks of items that are next to each other, so that every item is in exactly one chunk. A chunk may have at most `w` items. A chunk costs `base` plus the difference between its largest and its smallest item. Write `chunk_toll(tokens, w, base)` and return the smallest total cost of all the chunks.

## Input
- `tokens` (list of integers): the items, in order. It may be empty. At most `24` items. Each is from `0` to `60`.
- `w` (integer): the most items a chunk may have. `0 <= w <= 30`. A value of `0` is treated as `1`.
- `base` (integer): the fixed cost of every chunk. `0 <= base <= 50`.

## Output
An integer: the smallest total cost. It is `0` for an empty list.

## Notes
- A chunk with one item costs just `base`, because its largest and smallest items are the same.
- Different ways of cutting can have the same cost. Only the cost is returned.
- With `w` of `0`, every chunk is one item.

## Examples
- `chunk_toll([1, 5, 2, 9], 2, 3)` returns `12`. Cutting into `[1]`, `[5, 2]`, `[9]` costs `3`, then `3 + 3 = 6`, then `3`, which is `12`. Four chunks of one item cost `4 times 3 = 12` too. Every other cut is more expensive.
- `chunk_toll([4, 4, 4], 3, 5)` returns `5`. One chunk of all three items costs `5 + 0`, because the items are equal.
- `chunk_toll([], 2, 3)` returns `0`. There is nothing to cut.

## Constraints
- `0 <= len(tokens) <= 24`, `0 <= tokens[i] <= 60`, `0 <= w <= 30`, `0 <= base <= 50`
