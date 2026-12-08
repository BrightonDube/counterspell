# The Ward Spread

## Task
A row has `cells` cells. You must put `guards` identical markers in different cells, so that no two markers are in cells that are next to each other. Write `spread_ways(cells, markers)` and return how many different placements there are.

## Input
- `cells` (integer): the number of cells in the row. `0 <= cells <= 20`.
- `guards` (integer): the number of markers to place. `0 <= markers <= 20`.

## Output
An integer: the number of different placements with no two markers next to each other. It is `0` when there is not enough room.

## Notes
- The markers are identical, so a placement is only the set of cells that hold markers.
- Two cells are next to each other when their positions differ by `1`.
- Placing no markers is always exactly one way, even if the row has no cells.

## Examples
- `spread_ways(4, 2)` returns `3` — the markers must be at least `2` cells apart. The placements are cells `0` and `2`, `0` and `3`, and `1` and `3`.
- `spread_ways(5, 3)` returns `1` — three markers that are never next to each other must fill cells `0`, `2` and `4`.
- `spread_ways(3, 0)` returns `1` — no markers are placed, so there is exactly one way.

## Constraints
- `0 <= cells <= 20`, `0 <= markers <= 20`
