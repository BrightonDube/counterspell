# Twin Echoes

## Task
You are given a list of numbers. Write `repeating_echoes(echoes)` and return how many different numbers appear in the list at least twice.

## Input
- `echoes` (list of integers): the numbers. It may be empty. At most `40` items. Each is from `0` to `50`.

## Output
An integer: the number of different values that appear two or more times. It is `0` for an empty list.

## Notes
- Each value is counted once, however many times it repeats.
- A value that appears only once is not counted.

## Examples
- `repeating_echoes([4, 1, 4, 2, 1])` returns `2`. `4` appears twice and `1` appears twice. `2` appears once, so it is not counted.
- `repeating_echoes([3, 3, 3])` returns `1`. `3` appears three times, but it is counted once.
- `repeating_echoes([1, 2, 3])` returns `0`. Every number appears only once.

## Constraints
- `0 <= len(echoes) <= 40`
- `0 <= echoes[i] <= 50`
