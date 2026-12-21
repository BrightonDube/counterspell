# The Token Window

## Task
You are given a list of numbers, a window size `w`, and a number `mark`. A window is `w` numbers in a row. Write `token_window(tokens, w, mark)` and return the largest number of times `mark` appears in any one window. If the list has fewer than `w` numbers, use the whole list as the only window.

## Input
- `tokens` (list of integers): the numbers, in order. It may be empty. At most `24` items. Each is from `0` to `9`.
- `w` (integer): the window size. `0 <= w <= 30`.
- `mark` (integer): the number to count. `0 <= mark <= 9`.

## Output
An integer: the largest count of `mark` in any window of `min(w, len(tokens))` numbers in a row. It is `0` when `w` is `0` or the list is empty.

## Notes
- The window slides one position at a time from the start of the list to the end.
- A window of size `0` holds no numbers, so it counts nothing.
- If `w` is larger than the list, the whole list is the one window.

## Examples
- `token_window([1, 2, 1, 1, 2], 3, 1)` returns `2` ; the windows are `[1, 2, 1]`, `[2, 1, 1]` and `[1, 1, 2]`. Each holds two `1`s.
- `token_window([7, 7, 7], 2, 7)` returns `2` ; each window of two numbers is `[7, 7]`, which holds two `7`s.
- `token_window([1, 2, 3], 0, 1)` returns `0` ; a window of size `0` holds nothing.

## Constraints
- `0 <= len(tokens) <= 24`, `0 <= tokens[i] <= 9`, `0 <= w <= 30`, `0 <= mark <= 9`
