# The Toll Stairs

## Task
A staircase has stairs numbered from `0`. Standing on stair `i` costs `costs[i]`. From any stair you may move up one stair or two stairs. You may begin on either of the first two stairs, provided that stair exists. You reach the top when you move past the last stair. Write `toll_stairs(costs)` and return the smallest total cost to reach the top.

## Input
- `costs` (list of integers): the cost of each stair. It may be empty. At most `30` items. Each is from `0` to `100`.

## Output
An integer: the smallest total cost of the stairs you stand on, including the one you begin on. It is `0` for an empty staircase.

## Notes
- You pay the cost of every stair you stand on, including the stair where you begin.
- You may skip a stair by moving up two.
- If there is only one stair, you must begin there and pay its cost.

## Examples
- `toll_stairs([])` returns `0`. There are no stairs.
- `toll_stairs([10, 15, 20])` returns `15`. Begin on stair `1`, pay `15`, and move up two to pass the last stair.
- `toll_stairs([1, 100, 1, 1, 1, 100, 1, 1, 100, 1])` returns `6`. Stand on stairs `0, 2, 4, 6, 7, 9`, which cost `1` each. This avoids the three stairs that cost `100`.

## Constraints
- `0 <= len(costs) <= 30`; each toll is `0..100`
