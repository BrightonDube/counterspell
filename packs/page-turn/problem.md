# The Page Turn

## Task
A memory holds at most `f` pages. Pages arrive one at a time. If the arriving page is already in memory, nothing is loaded. If it is not, that is a miss: the page is loaded, and if memory is already full, the page that was loaded earliest is removed first. Write `page_turn(pages, f)` and return the number of misses.

## Input
- `pages` (list of integers): the pages in the order they arrive. It may be empty. At most `24` items. Each is from `0` to `30`.
- `f` (integer): how many pages memory can hold. `1 <= f <= 6`.

## Output
An integer from `0` to `len(pages)`: the number of arrivals whose page was not in memory.

## Notes
- Memory starts empty, so the first arrival of any page is a miss.
- The page removed is the one loaded earliest. Using a page again does not change this order.
- A page that was removed and arrives again is a miss again.

## Examples
- `page_turn([0, 1, 2, 0, 3, 1], 2)` returns `6`. Memory holds two pages. `0` and `1` are loaded. `2` pushes out `0`, then `0` pushes out `1`, then `3` pushes out `2`, then `1` pushes out `0`. Every arrival is a miss.
- `page_turn([2, 6, 2, 5, 2], 2)` returns `4`. The second use of page `2` is a hit, but it was still loaded first. Loading page `5` removes it. The final `2` is a miss.
- `page_turn([], 3)` returns `0`. No pages arrive.

## Constraints
- `0 <= len(pages) <= 24` with `0 <= page <= 30`
- `1 <= f <= 6`
