# The Mask Rite

## Task
You are given a list of weights and a limit. Choose any of the items, none or all of them. A choice is allowed when the weights of the chosen items add up to at most the limit. Write `mask_rite(weights, cap)` and return how many different choices are allowed.

## Input
- `weights` (list of integers): the weight of each item. It may be empty. At most `20` items. Each weight is from `0` to `30`.
- `cap` (integer): the limit on the total weight. `0 <= cap <= 60`.

## Output
An integer: the number of allowed choices, including the choice of no items.

## Notes
- Two choices are different when they pick different positions in the list. Equal weights at two positions give separate choices.
- Choosing no items has a total of `0`, so it is always allowed.
- A weight of `0` is allowed. Choosing it never raises the total.

## Examples
- `mask_rite([1, 2, 3], 3)` returns `5` ΓÇö the allowed choices are none, `{1}`, `{2}`, `{3}` and `{1, 2}`. `{1, 3}` adds up to 4, which is over the limit.
- `mask_rite([], 0)` returns `1` ΓÇö there are no items, so the only choice is to pick nothing.
- `mask_rite([5], 3)` returns `1` ΓÇö the item weighs 5, which is over the limit of 3. Only the choice of nothing fits.

## Constraints
- `0 <= len(weights) <= 20`
- `0 <= weights[i] <= 30`
- `0 <= cap <= 60`
