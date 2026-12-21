# The Pack Shelf

## Task
You are given a list of items. Each item has a weight and a worth, written `[weight, worth]`. You may take each item at most once, as long as the total weight you take is at most `cap`. Write `pack_worth(items, cap)` and return the largest total worth you can take.

## Input
- `items` (list of pairs of integers): each item is `[weight, worth]`. It may be empty. At most `12` items. Each number is from `1` to `60`.
- `cap` (integer): the most total weight you may take. `0 <= cap <= 60`.

## Output
An integer: the largest total worth of a group of items whose total weight is at most `cap`. It is `0` when no item fits, or when there are no items.

## Notes
- Each item can be taken once or not at all.
- You do not have to use up all of `cap`.
- Because every weight is at least `1`, a `cap` of `0` takes nothing.

## Examples
- `pack_worth([[1, 1]], 1)` returns `1`. The only item weighs `1`, which fits, and it is worth `1`.
- `pack_worth([[2, 3], [3, 4], [4, 5]], 5)` returns `7`. The items of weight `2` and `3` weigh `5` together and are worth `3 + 4 = 7`. The item of weight `4` alone is worth only `5`.
- `pack_worth([[5, 10]], 3)` returns `0`. The only item weighs `5`, which is more than `3`.

## Constraints
- `0 <= len(items) <= 12` rows of `[weight, worth]`, each `1..60`; `0 <= cap <= 60`
