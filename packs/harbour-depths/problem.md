# The Harbour Depths

## Task
Write `deepest_water(heights)` to choose two posts that hold the most water. For posts at positions `left` and `right`, multiply the shorter height by `right - left`. Ignore the heights of any posts between them.

## Input
- `heights` (list of integers): post heights from left to right.

## Output
Return the greatest amount as an integer. Return `0` if there are fewer than two posts.

## Examples
- `deepest_water([1, 3, 2, 4])` returns `6`. The posts of height `3` and `4` are two positions apart, so they hold `3 * 2` units.
- `deepest_water([5, 5])` returns `5`. The posts are one position apart.
- `deepest_water([2, 1, 1, 2])` returns `6`. The end posts are three positions apart and both have height `2`.

## Constraints
- `0 <= len(heights) <= 40`
- `0 <= heights[i] <= 9`
