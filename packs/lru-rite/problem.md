# The LRU Rite

## Task
A memory holds at most `f` pages. Pages arrive one at a time. If the arriving page is already in memory, nothing is loaded. If it is not, that is a miss: the page is loaded, and if memory is already full, the page that was used least recently is removed first. "LRU" means "least recently used". Write `lru_rite(pages, f)` and return the number of misses.

## Input
- `pages` (list of integers): the pages in the order they arrive. It may be empty. At most `24` items. Each page is from `0` to `30`.
- `f` (integer): how many pages memory can hold. `1 <= f <= 6`.

## Output
An integer from `0` to `len(pages)`: the number of arrivals whose page was not in memory.

## Notes
- Memory starts empty, so the first arrival of any page is a miss.
- Every arrival counts as a use of that page, whether it was already in memory or not.
- A page that was removed and arrives again is a miss again.

## Examples
- `lru_rite([0, 1, 2, 0], 2)` returns `4`: pages `0` and `1` are misses and fill memory. Page `2` is a miss, and `0` was used longest ago, so `0` is removed. Page `0` arrives again and is a miss.
- `lru_rite([4, 8, 4, 9, 4], 2)` returns `3`: the second use of page `4` is a hit. It makes `4` more recent than `8`, so loading `9` removes `8`. The final `4` is still in memory.
- `lru_rite([], 3)` returns `0`: no pages arrive.

## Constraints
- `0 <= len(pages) <= 24`
- `0 <= page <= 30` for every page
- `1 <= f <= 6`
