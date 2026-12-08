# The Merge Glow

## Task
Two chains each hold numbers in order from low to high. A chain is stored as two lists: a list of numbers and a list of links. The link of a cell says which cell comes next. Starting at cell `0` and following the links gives the chain's numbers in order.

Write `merge_glow(amarks, anxt, bmarks, bnxt)`. Return one list that holds the numbers of both chains, merged by the method in the Notes. When each chain is in order from low to high, the result is every number from both chains, in order from low to high.

## Input
- `amarks` (list of integers): the numbers in the first chain. `0 <= amarks[i] <= 99`. It may be empty. At most `40` items.
- `anxt` (list of integers): the links of the first chain. `anxt[i]` is the number of the cell that comes after cell `i`, or `-1` if cell `i` is the last one. `-1 <= anxt[i] <= 39`. It may be empty.
- `bmarks` (list of integers): the numbers in the second chain. Same rules as `amarks`.
- `bnxt` (list of integers): the links of the second chain. Same rules as `anxt`.

## Output
A list of integers: the numbers that the method in the Notes takes from the two chains. When each chain is in order from low to high, this is every number on the first chain's walk and every number on the second chain's walk, in order from low to high. The list is empty when both chains are empty.

## Notes
- A chain's walk starts at cell `0` and follows the links until it reaches `-1`. A chain whose lists are empty has no numbers.
- Only cells that the walk reaches belong to the chain. Other cells in the lists are ignored. The walk does not have to visit the cells in list order.
- Equal numbers are all kept, so a number that is on both chains appears twice.
- In a tidy test, `amarks` and `anxt` have the same length, and so do `bmarks` and `bnxt`, every link points to a real cell, each walk ends at `-1`, and each walk is in order from low to high.
- Some tests are not tidy: a list is shorter than its partner list, a link points to a cell that is not there, a walk goes down instead of up, or links loop back. For those tests, return exactly what the method below gives. The method only ever compares the two current numbers. It does not sort, so if a chain goes down, its numbers come out in the order of its walk and the result is not in order from low to high.
- The method, for the two chains, step by step:
  1. Each chain starts at cell `0`. A chain whose links list is empty starts at `-1` instead.
  2. Before you read anything, check the current cell `k` of a chain. It is usable only when `0 <= k`, `k < len(marks)` and `k < len(links)` for that chain. If it is not usable, that chain has no current cell, and you must not read `marks[k]` or `links[k]`. A chain whose numbers list is empty never has a usable cell, even when its links list is not empty.
  3. While both chains have a usable current cell, take the lower of the two current numbers. If they are equal, take the first chain's number. Add it to the result and move that chain to its link, `links[k]`.
  4. When only one chain has a usable current cell, add its number to the result, move to its link, and check the new cell the same way. Repeat until it has none.
  5. Stop as soon as the result holds `len(amarks) + len(bmarks) + 1` numbers. This is why links that loop back cannot run forever.

## Examples
- `merge_glow([1, 3, 5], [1, 2, -1], [2, 4], [1, -1])` returns `[1, 2, 3, 4, 5]` — the first chain is `1, 3, 5` and the second chain is `2, 4`. Merged, they give `1, 2, 3, 4, 5`.
- `merge_glow([], [], [7], [-1])` returns `[7]` — the first chain is empty, so the answer is the second chain, `7`.
- `merge_glow([2, 4], [1, -1], [1, 3, 5], [1, 2, -1])` returns `[1, 2, 3, 4, 5]` — the first chain is `2, 4` and the second chain is `1, 3, 5`.

## Constraints
- `0 <= len(amarks) <= 40`, `0 <= len(anxt) <= 40`, `0 <= len(bmarks) <= 40` and `0 <= len(bnxt) <= 40`
- `0 <= amarks[i] <= 99` and `0 <= bmarks[i] <= 99`
- `-1 <= anxt[i] <= 39` and `-1 <= bnxt[i] <= 39`
- In a tidy test, each walk is in order from low to high and ends at `-1`.
