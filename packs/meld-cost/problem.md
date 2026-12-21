# The Meld Cost

## Task
You are given a list of pile sizes. You can meld two piles into one new pile. Melding two piles costs the sum of their sizes, and the new pile has that size. You can keep melding, including the new piles, until only one pile is left. Write `meld_cost(sizes)` and return the smallest total cost of all the melds.

## Input
- `sizes` (list of integers): the pile sizes. It may be empty. At most `40` items. Each is from `1` to `99`.

## Output
An integer: the smallest total cost to meld all the piles into one. It is `0` when there is one pile or none.

## Notes
- The order of the melds changes the total cost, so you have to choose it carefully.
- A pile made by a meld can be melded again, and its size counts again in the next cost.
- With no piles or one pile, no meld is needed.

## Examples
- `meld_cost([1, 2, 3])` returns `9` — meld `1` and `2` for a cost of `3`, which makes a pile of `3`. Then meld `3` and `3` for a cost of `6`. The total is `3 + 6 = 9`. Melding `2` and `3` first would cost `5 + 6 = 11`.
- `meld_cost([4, 4, 4, 4])` returns `32` — meld two pairs first: `4 + 4 = 8` twice, which costs `8 + 8`. Then meld `8` and `8` for `16`. The total is `8 + 8 + 16 = 32`.
- `meld_cost([])` returns `0` — there are no piles.

## Constraints
- `0 <= len(sizes) <= 40`, `1 <= sizes[i] <= 99`
