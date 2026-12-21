# The Sigil Board

## Task
Place `n` pieces on an `n` by `n` square board, with at most one piece on each square. No two pieces may share a row, a column or a diagonal. Count the different ways to place all `n` pieces.

Write `sigil_count(n)`. Return that count.

## Input
- `n` (integer): the side length of the board, so the board has `n` rows and `n` columns. `0 <= n <= 8`.

## Output
An integer: the number of different ways to place the `n` pieces. Two ways are different when at least one piece is on a different square.

## Notes
- Two squares are on the same diagonal when they are the same number of rows apart as columns apart.
- A way and its rotations or mirror images are counted separately, because they put pieces on different squares.
- Some boards have no valid way at all. Then the answer is `0`.
- An empty board (`n = 0`) has exactly one way: place nothing. So the answer is `1`.
- This is the well-known "n queens" puzzle. The pieces attack the way chess queens do.

## Examples
- `sigil_count(4)` returns `2` — on a 4 by 4 board there are exactly two valid ways. They are mirror images of each other.
- `sigil_count(1)` returns `1` — one square, one piece, so there is one way.
- `sigil_count(3)` returns `0` — on a 3 by 3 board, any way to place 3 pieces puts two of them in the same row, column or diagonal.

## Constraints
- `0 <= n <= 8`
