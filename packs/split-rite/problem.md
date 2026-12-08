# The Split Rite

## Task
A network has `n` towers, numbered `0` to `n - 1`, joined by links. Some links have failed. The links that still work split the towers into isles: two towers are in the same isle when you can get from one to the other by working links, directly or through other towers. A tower with no working link is an isle by itself. An isle can still work only if it holds more than half of all `n` towers. Write `split_rite(n, links, down)` and return how many isles can still work.

## Input
- `n` (integer): the number of towers. `0 <= n <= 15`.
- `links` (list of pairs of integers): each `[a, b]` is a link between tower `a` and tower `b`, usable in both directions. Each number is from `0` to `15`. It may be empty. At most `24` items.
- `down` (list of integers): zero-based positions of failed links. It may be empty. At most `24` items. Each is from `0` to `23`.

## Output
An integer: the number of isles that hold more than half of all `n` towers.

## Notes
- Ignore any position in `down` that does not exist in `links`. Repeated positions have the same effect as listing a position once.
- "More than half" is strict. An isle with exactly half of the towers does not count.
- Every tower belongs to exactly one isle.
- A link with an end that is not in `0` to `n - 1` is ignored.

## Examples
- `split_rite(6, [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [2, 3]], [6])` returns `0`. The two triangles `0, 1, 2` and `3, 4, 5` are joined only by link number `6`, which has failed. Each isle has `3` towers. Half of `6` is `3`, and `3` is not more than `3`.
- `split_rite(7, [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 4], [3, 4]], [7])` returns `1`. Link number `7`, `[3, 4]`, has failed. The isles are `0, 1, 2, 3` and `4, 5, 6`. Half of `7` is `3.5`. The isle of `4` is more than that, and the isle of `3` is not.
- `split_rite(5, [[0, 1], [1, 2], [2, 3], [3, 4]], [])` returns `1`. No link has failed, so all `5` towers form one isle. That is more than `2.5`.

## Constraints
- `0 <= n <= 15`, `0 <= len(links) <= 24`, `0 <= len(down) <= 24`, with entries from `0` to `23`
- `links` rows whose endpoints lie outside `0..n-1` name no tower and are skipped.
