# The Sentry Gap

## Task
There are `cells` posts in a row. You must put `sentries` identical markers on different posts, so that there are at least `gap` empty posts between any two markers. Write `sentry_ways(cells, sentries, gap)` and return how many different layouts there are.

## Input
- `cells` (integer): the number of posts. `0 <= cells <= 20`.
- `sentries` (integer): the number of markers to place. `0 <= sentries <= 20`.
- `gap` (integer): the fewest empty posts required between two markers. `0 <= gap <= 10`.

## Output
An integer: the number of different layouts that meet the gap rule. It is `0` when there are not enough posts.

## Notes
- The markers are identical, so a layout is only the set of posts that hold markers.
- Posts with a marker are at least `gap + 1` apart in position.
- Placing no markers is always exactly one layout, even if the row has no posts.

## Examples
- `sentry_ways(5, 2, 1)` returns `6` — the markers must be at least `2` posts apart. The layouts are posts `0` and `2`, `0` and `3`, `0` and `4`, `1` and `3`, `1` and `4`, and `2` and `4`.
- `sentry_ways(4, 2, 2)` returns `1` — the markers must be at least `3` posts apart. Only posts `0` and `3` fit.
- `sentry_ways(3, 0, 1)` returns `1` — no markers are placed, so there is exactly one layout.

## Constraints
- `0 <= cells <= 20`, `0 <= sentries <= 20`, `0 <= gap <= 10`
