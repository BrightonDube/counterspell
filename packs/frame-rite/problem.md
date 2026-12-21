# The Frame Rite

## Task
A memory frame holds at most `f` pages. Pages arrive one at a time, and you can see the whole list in advance. If the arriving page is already in the frame, nothing happens. Otherwise it is a fault: the page must be loaded, and if the frame is full you first remove one page. You choose the page that will be needed again the farthest in the future, or one that is never needed again. Write `frame_rite(pages, f)` and return the number of faults.

## Input
- `pages` (list of integers): the pages in the order they arrive. It may be empty. At most `24` items. Each is from `0` to `30`.
- `f` (integer): the size of the frame. `1 <= f <= 6`.

## Output
An integer: the number of faults. This is the fewest faults that any way of removing pages can reach.

## Notes
- The frame starts empty, so the first arrival of every page is a fault.
- A page that is never needed again counts as the farthest of all.
- If several pages tie for farthest, removing any of them gives the same fault count.

## Examples
- `frame_rite([0, 1, 2, 0, 3, 1, 4], 2)` returns `6`. `0` and `1` are faults. `2` is a fault and `1` is needed farthest away, so it is removed. `0` is found. `3` is a fault, and `0` and `2` are never needed again. `1` is a fault again, and `4` is the last fault.
- `frame_rite([0, 1, 0, 1], 2)` returns `2`. `0` and `1` are faults and fill the frame. The next `0` and `1` are found.
- `frame_rite([], 3)` returns `0`. No pages arrive.

## Constraints
- `0 <= len(pages) <= 24` with `0 <= page <= 30`, `1 <= f <= 6`
