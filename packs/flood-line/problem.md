# The Flood Line

## Task
Write `trapped_water(heights)` to find the total water trapped above a row of posts. At each position, find the tallest post at or to its left and the tallest post at or to its right. The water at that position is the smaller of those two heights minus the height of the post itself.

## Input
- `heights` (list of integers): post heights from left to right.

## Output
Return the total as an integer. Fewer than three posts trap no water.

## Examples
- `trapped_water([3, 0, 1, 0, 3])` returns `8`. The middle posts hold `3`, `2` and `3` units.
- `trapped_water([1, 2, 3])` returns `0`. No post has a taller post on both sides.
- `trapped_water([2, 0, 2])` returns `2`. The middle post is two units lower than both ends.

## Constraints
- `0 <= len(heights) <= 40`
- `0 <= heights[i] <= 9`
