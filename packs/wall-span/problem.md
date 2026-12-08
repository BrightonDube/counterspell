# The Widest Canvas

## Task
A wall is a row of blocks, and each block has a height. A canvas is stretched across a run of blocks that are next to each other. The canvas height cannot be more than the height of any block in the run. Its area is its height times the number of blocks in the run. Write `widest_fit(wall)` and return the largest area of any canvas.

## Input
- `wall` (list of integers): the block heights, in order. It may be empty. At most `40` items. Each is from `0` to `9`.

## Output
An integer: the largest canvas area. It is `0` for an empty wall.

## Notes
- The best height for a run is the height of its shortest block.
- A run can be a single block.
- A block of height `0` can only make an area of `0`.

## Examples
- `widest_fit([2, 1, 5, 6, 2, 3])` returns `10` ; the blocks `5` and `6` are next to each other and both are at least `5`, so a canvas of height `5` fits across two blocks: `5 × 2 = 10`. No other run gives more.
- `widest_fit([2, 1, 2])` returns `3` ; all three blocks are at least `1`, so a canvas of height `1` fits across three blocks: `1 × 3 = 3`.
- `widest_fit([])` returns `0` ; there are no blocks.

## Constraints
- `0 <= len(wall) <= 40`
- `0 <= wall[i] <= 9`
