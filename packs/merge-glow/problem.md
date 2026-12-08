# The Merge Glow

## Task
A chain is a way to store a list of numbers using two lists. The first list holds the numbers. The second list holds links. Cell `k` has the number `marks[k]` and the link `links[k]`. The link says which cell comes next, and `-1` means there is no next cell.

To read a chain, start at cell `0`, write down its number, then follow its link to the next cell. Repeat. The numbers you write down are the chain's walk.

You are given two chains. Write `merge_glow(amarks, anxt, bmarks, bnxt)`. Walk both chains at the same time. At each step, take the lower of the two current numbers and move that chain on by one cell. Return the numbers you took, in the order you took them.

## Input
- `amarks` (list of integers): the numbers of the first chain. `0 <= amarks[i] <= 99`. It may be empty. At most `40` items.
- `anxt` (list of integers): the links of the first chain. `-1 <= anxt[i] <= 39`. It may be empty. At most `40` items.
- `bmarks` (list of integers): the numbers of the second chain. Same rules as `amarks`.
- `bnxt` (list of integers): the links of the second chain. Same rules as `anxt`.

The two lists of one chain can have different lengths.

## Output
A list of integers: the numbers you took, in order.

If the walk of each chain never goes down and ends at `-1`, the result holds every number of both walks, from low to high. A number that is on both chains appears twice. The result is empty when neither chain has a number to take, for example when both are empty.

## Notes
These rules say exactly what to do. They also cover chains that are broken.
- A cell number `k` is real when `0 <= k`, `k < len(marks)` and `k < len(links)`. Any other number, including `-1`, is not real.
- Check that a cell is real before you read it. Never read `marks[k]` or `links[k]` when `k` is not real.
- Each chain starts at cell `0`. If cell `0` is not real, that chain has no numbers.
- A chain is finished when its current cell is not real.
- While both chains are unfinished, compare their two current numbers. Take the lower one. If they are equal, take the number of the first chain.
- Add the number you took to the result. Then move that chain to its link.
- When one chain is finished, take the numbers of the other chain one by one, in walk order, until it is finished too.
- Stop as soon as the result holds `len(amarks) + len(bmarks) + 1` numbers. This stops links that loop back.
- Cells that the walk never reaches are ignored.
- A chain that goes down is not sorted for you. Its numbers come out in the order of its walk.

A broken chain, worked by hand. Take `amarks = [4, 1]`, `anxt = [5, -1]`, `bmarks = [2]` and `bnxt = [-1]`. Both chains start at cell `0`. The current numbers are `4` and `2`, so take `2` and move the second chain to `-1`. That chain is finished. The first chain has cell `0`, so take `4`. Its link is `5`, which is not a cell, so it is finished. The result is `[2, 4]`. The `1` in cell `1` is never reached.

## Examples
- `merge_glow([1, 3, 5], [1, 2, -1], [2, 4], [1, -1])` returns `[1, 2, 3, 4, 5]` — the first chain's walk is `1, 3, 5` and the second chain's walk is `2, 4`. Merged from low to high, they give `1, 2, 3, 4, 5`.
- `merge_glow([], [], [7], [-1])` returns `[7]` — the first chain is empty, so only the second chain gives a number, `7`.
- `merge_glow([2, 4], [1, -1], [1, 3, 5], [1, 2, -1])` returns `[1, 2, 3, 4, 5]` — the first chain's walk is `2, 4` and the second chain's walk is `1, 3, 5`.

## Constraints
- `0 <= len(amarks) <= 40`, `0 <= len(anxt) <= 40`, `0 <= len(bmarks) <= 40` and `0 <= len(bnxt) <= 40`
- `0 <= amarks[i] <= 99` and `0 <= bmarks[i] <= 99`
- `-1 <= anxt[i] <= 39` and `-1 <= bnxt[i] <= 39`
